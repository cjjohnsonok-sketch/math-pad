// Tiny zero-dependency MQTT 3.1.1 over WebSocket (QoS 0 + Retain) for live car rooms
(function (global) {
  const enc = new TextEncoder();
  const dec = new TextDecoder();

  function encodeRemainingLength(len) {
    const out = [];
    let x = len;
    do {
      let byte = x % 128;
      x = Math.floor(x / 128);
      if (x > 0) byte |= 0x80;
      out.push(byte);
    } while (x > 0);
    return out;
  }

  function encodeUtf8String(str) {
    const bytes = enc.encode(str);
    const out = new Uint8Array(2 + bytes.length);
    out[0] = (bytes.length >> 8) & 0xff;
    out[1] = bytes.length & 0xff;
    out.set(bytes, 2);
    return out;
  }

  function concatArrays(parts) {
    let total = 0;
    for (const p of parts) total += p.length;
    const out = new Uint8Array(total);
    let offset = 0;
    for (const p of parts) {
      out.set(p, offset);
      offset += p.length;
    }
    return out;
  }

  function buildPacket(headerByte, varAndPayload) {
    const rem = new Uint8Array(encodeRemainingLength(varAndPayload.length));
    return concatArrays([new Uint8Array([headerByte]), rem, varAndPayload]);
  }

  class MqttLiteClient {
    constructor(url, opts = {}) {
      this.url = url;
      this.clientId = opts.clientId || ("ptq_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4));
      this.onConnect = opts.onConnect || (() => {});
      this.onMessage = opts.onMessage || (() => {});
      this.onDisconnect = opts.onDisconnect || (() => {});
      this.onError = opts.onError || (() => {});

      this.ws = null;
      this.connected = false;
      this.closedByUser = false;
      this.packetId = 1;
      this.subscriptions = new Set();
      this.rxBuf = new Uint8Array(0);
      this.pingTimer = null;
      this.reconnectTimer = null;

      this._onVisibility = () => {
        if (!document.hidden && !this.closedByUser && !this.connected) {
          this.connect();
        }
      };
      document.addEventListener("visibilitychange", this._onVisibility);
    }

    connect() {
      if (this.closedByUser) return;
      clearTimeout(this.reconnectTimer);
      if (this.ws && (this.ws.readyState === WebSocket.CONNECTING || this.ws.readyState === WebSocket.OPEN)) {
        return;
      }
      this.rxBuf = new Uint8Array(0);
      try {
        this.ws = new WebSocket(this.url, "mqtt");
        this.ws.binaryType = "arraybuffer";
      } catch (err) {
        this.onError(err);
        this._scheduleReconnect();
        return;
      }

      this.ws.onopen = () => {
        // MQTT 3.1.1 CONNECT: protocol "MQTT", level 4, cleanSession=1, keepalive=30s
        const varHeader = new Uint8Array([0x00, 0x04, 0x4d, 0x51, 0x54, 0x54, 0x04, 0x02, 0x00, 30]);
        const payload = encodeUtf8String(this.clientId);
        const pkt = buildPacket(0x10, concatArrays([varHeader, payload]));
        this.ws.send(pkt);
      };

      this.ws.onmessage = (evt) => {
        const chunk = new Uint8Array(evt.data);
        this.rxBuf = concatArrays([this.rxBuf, chunk]);
        this._drainBuffer();
      };

      this.ws.onerror = (err) => {
        this.onError(err);
      };

      this.ws.onclose = () => {
        const wasConnected = this.connected;
        this.connected = false;
        clearInterval(this.pingTimer);
        if (wasConnected && !this.closedByUser) {
          this.onDisconnect();
        }
        if (!this.closedByUser) {
          this._scheduleReconnect();
        }
      };
    }

    _scheduleReconnect() {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = setTimeout(() => {
        if (!this.closedByUser && !this.connected) this.connect();
      }, 1800);
    }

    _drainBuffer() {
      while (this.rxBuf.length >= 2) {
        let mult = 1;
        let remLen = 0;
        let idx = 1;
        let completeLen = false;
        while (idx < this.rxBuf.length && idx <= 4) {
          const b = this.rxBuf[idx++];
          remLen += (b & 0x7f) * mult;
          if ((b & 0x80) === 0) {
            completeLen = true;
            break;
          }
          mult *= 128;
        }
        if (!completeLen) return;
        const totalLen = idx + remLen;
        if (this.rxBuf.length < totalLen) return;

        const header = this.rxBuf[0];
        const body = this.rxBuf.slice(idx, totalLen);
        this.rxBuf = this.rxBuf.slice(totalLen);
        this._handlePacket(header, body);
      }
    }

    _handlePacket(header, body) {
      const type = header >> 4;
      if (type === 2) {
        // CONNACK
        if (body.length >= 2 && body[1] === 0) {
          this.connected = true;
          clearInterval(this.pingTimer);
          this.pingTimer = setInterval(() => {
            if (this.ws && this.ws.readyState === WebSocket.OPEN) {
              this.ws.send(new Uint8Array([0xc0, 0x00])); // PINGREQ
            }
          }, 20000);
          // Re-subscribe any active topics
          for (const topic of this.subscriptions) {
            this._sendSubscribe(topic);
          }
          this.onConnect();
        } else {
          this.onError(new Error("Broker rejected connection"));
        }
      } else if (type === 3) {
        // PUBLISH
        if (body.length < 2) return;
        const topicLen = (body[0] << 8) | body[1];
        const topic = dec.decode(body.slice(2, 2 + topicLen));
        const qos = (header >> 1) & 0x03;
        let pos = 2 + topicLen;
        if (qos > 0) pos += 2; // skip packet identifier
        const payloadStr = dec.decode(body.slice(pos));
        this.onMessage(topic, payloadStr);
      }
    }

    subscribe(topic) {
      this.subscriptions.add(topic);
      if (this.connected) this._sendSubscribe(topic);
    }

    _sendSubscribe(topic) {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
      const pid = this.packetId++ & 0xffff || 1;
      const header = new Uint8Array([(pid >> 8) & 0xff, pid & 0xff]);
      const topicBuf = encodeUtf8String(topic);
      const qos = new Uint8Array([0x00]);
      const pkt = buildPacket(0x82, concatArrays([header, topicBuf, qos]));
      this.ws.send(pkt);
    }

    publish(topic, messageStr, retain = false) {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
      const headerByte = retain ? 0x31 : 0x30; // QoS 0, retain flag
      const topicBuf = encodeUtf8String(topic);
      const payloadBuf = enc.encode(messageStr);
      const pkt = buildPacket(headerByte, concatArrays([topicBuf, payloadBuf]));
      this.ws.send(pkt);
      return true;
    }

    close() {
      this.closedByUser = true;
      this.connected = false;
      clearInterval(this.pingTimer);
      clearTimeout(this.reconnectTimer);
      document.removeEventListener("visibilitychange", this._onVisibility);
      try {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
          this.ws.send(new Uint8Array([0xe0, 0x00])); // DISCONNECT
        }
        if (this.ws) this.ws.close();
      } catch {}
      this.ws = null;
    }
  }

  global.MqttLiteClient = MqttLiteClient;
})(window);
