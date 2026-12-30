// Browser or Node. Supply the bytes of the bundled flow.wasm.
// Every preview uses a fresh instance of the same compiled Love module.
export async function createPreview(bytes) {
  const module = await WebAssembly.compile(bytes);
  if (WebAssembly.Module.imports(module).length) throw Error('Expected a standalone Flow module');
  const encoder = new TextEncoder();
  const decoder = new TextDecoder('utf-8', {fatal: true});
  return function preview(source, {action = 'simulate', name = '', value = 0} = {}) {
    if (typeof source !== 'string' || !['check', 'simulate'].includes(action) ||
        typeof name !== 'string' || !Number.isSafeInteger(value)) throw TypeError('Invalid preview');
    if (source.length > 32768 || name.length > 72) throw RangeError('Preview input too large');
    const record = {action, source, name, value, generation: 0, owner: '', incident: 0};
    const input = encoder.encode(JSON.stringify(record));
    if (input.length > 262144) throw RangeError('Record exceeds 256 KiB');
    const api = new WebAssembly.Instance(module, {}).exports;
    api.__wasm_call_ctors?.();
    const cap = 4 * 1024 * 1024;
    const src = api.blood_alloc(input.length, 16);
    const dest = api.blood_alloc(cap, 16);
    if (!src || !dest) throw Error('Flow memory unavailable');
    new Uint8Array(api.memory.buffer, src, input.length).set(input);
    const length = api.love_preview(src, input.length, dest, cap);
    if (!length || length > cap) throw Error('No preview returned');
    return JSON.parse(decoder.decode(new Uint8Array(api.memory.buffer, dest, length)));
  };
}
