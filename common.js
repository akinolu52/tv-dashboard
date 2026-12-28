// Shared by the TV page and the phone page.
// Two free public relays, so one being unreachable doesn't stop messages.
// Everything is encrypted with a key made from the TV code.
var BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];

function keysFor(code) {
  var enc = new TextEncoder();
  return crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits'])
    .then(function (base) {
      return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('tvdash-v1'), iterations: 100000 }, base, 512);
    })
    .then(function (bits) {
      var topic = 'tvdash/' + Array.from(new Uint8Array(bits, 32, 16), function (n) { return n.toString(16).padStart(2, '0'); }).join('');
      return crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt'])
        .then(function (key) { return { key: key, topic: topic }; });
    });
}
function seal(key, obj) {
  var iv = crypto.getRandomValues(new Uint8Array(12));
  return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, new TextEncoder().encode(JSON.stringify(obj)))
    .then(function (data) {
      var out = new Uint8Array(12 + data.byteLength);
      out.set(iv); out.set(new Uint8Array(data), 12);
      return mqtt.Buffer ? mqtt.Buffer.from(out) : out;
    });
}
function unseal(key, bytes) {
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, key, bytes.slice(12))
    .then(function (data) { return JSON.parse(new TextDecoder().decode(data)); });
}
