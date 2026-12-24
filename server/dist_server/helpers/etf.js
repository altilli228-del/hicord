// Small pure-JavaScript Erlang Term Format (ETF) codec.
// Used as a fallback when the native erlpack addon is not available for the
// current Node version, so desktop clients (encoding=etf) can still connect.
const VERSION = 131;
const TAGS = {
    NEW_FLOAT_EXT: 70,
    BIT_BINARY_EXT: 77,
    SMALL_INTEGER_EXT: 97,
    INTEGER_EXT: 98,
    FLOAT_EXT: 99,
    ATOM_EXT: 100,
    SMALL_TUPLE_EXT: 104,
    LARGE_TUPLE_EXT: 105,
    NIL_EXT: 106,
    STRING_EXT: 107,
    LIST_EXT: 108,
    BINARY_EXT: 109,
    SMALL_BIG_EXT: 110,
    LARGE_BIG_EXT: 111,
    SMALL_ATOM_EXT: 115,
    MAP_EXT: 116,
    ATOM_UTF8_EXT: 118,
    SMALL_ATOM_UTF8_EXT: 119,
};

function encodeAtom(name, chunks) {
    const bytes = Buffer.from(String(name), 'utf8');
    if (bytes.length < 256) {
        chunks.push(Buffer.from([TAGS.SMALL_ATOM_UTF8_EXT, bytes.length]), bytes);
    }
    else {
        const header = Buffer.alloc(3);
        header[0] = TAGS.ATOM_UTF8_EXT;
        header.writeUInt16BE(bytes.length, 1);
        chunks.push(header, bytes);
    }
}

function encodeBigInt(value, chunks) {
    let n = value < 0n ? -value : value;
    const negative = value < 0n ? 1 : 0;
    const digits = [];
    while (n > 0n) {
        digits.push(Number(n & 0xffn));
        n >>= 8n;
    }
    if (digits.length === 0) {
        digits.push(0);
    }
    if (digits.length < 256) {
        chunks.push(Buffer.from([TAGS.SMALL_BIG_EXT, digits.length, negative]), Buffer.from(digits));
    }
    else {
        const header = Buffer.alloc(6);
        header[0] = TAGS.LARGE_BIG_EXT;
        header.writeUInt32BE(digits.length, 1);
        header[5] = negative;
        chunks.push(header, Buffer.from(digits));
    }
}

function encodeValue(value, chunks) {
    if (value === null) {
        encodeAtom('nil', chunks);
        return;
    }
    if (value === undefined) {
        encodeAtom('undefined', chunks);
        return;
    }
    if (typeof value === 'boolean') {
        encodeAtom(value ? 'true' : 'false', chunks);
        return;
    }
    if (typeof value === 'string') {
        const bytes = Buffer.from(value, 'utf8');
        const header = Buffer.alloc(5);
        header[0] = TAGS.BINARY_EXT;
        header.writeUInt32BE(bytes.length, 1);
        chunks.push(header, bytes);
        return;
    }
    if (typeof value === 'bigint') {
        encodeBigInt(value, chunks);
        return;
    }
    if (typeof value === 'number') {
        if (Number.isInteger(value) && Number.isSafeInteger(value)) {
            if (value >= 0 && value < 256) {
                chunks.push(Buffer.from([TAGS.SMALL_INTEGER_EXT, value]));
            }
            else if (value >= -2147483648 && value <= 2147483647) {
                const b = Buffer.alloc(5);
                b[0] = TAGS.INTEGER_EXT;
                b.writeInt32BE(value, 1);
                chunks.push(b);
            }
            else {
                encodeBigInt(BigInt(value), chunks);
            }
        }
        else {
            const b = Buffer.alloc(9);
            b[0] = TAGS.NEW_FLOAT_EXT;
            b.writeDoubleBE(value, 1);
            chunks.push(b);
        }
        return;
    }
    if (Buffer.isBuffer(value) || value instanceof Uint8Array) {
        const bytes = Buffer.from(value);
        const header = Buffer.alloc(5);
        header[0] = TAGS.BINARY_EXT;
        header.writeUInt32BE(bytes.length, 1);
        chunks.push(header, bytes);
        return;
    }
    if (Array.isArray(value)) {
        if (value.length === 0) {
            chunks.push(Buffer.from([TAGS.NIL_EXT]));
            return;
        }
        const header = Buffer.alloc(5);
        header[0] = TAGS.LIST_EXT;
        header.writeUInt32BE(value.length, 1);
        chunks.push(header);
        for (const item of value) {
            encodeValue(item, chunks);
        }
        chunks.push(Buffer.from([TAGS.NIL_EXT]));
        return;
    }
    if (typeof value === 'object') {
        const entries = Object.entries(value).filter(([, v]) => v !== undefined && typeof v !== 'function');
        const header = Buffer.alloc(5);
        header[0] = TAGS.MAP_EXT;
        header.writeUInt32BE(entries.length, 1);
        chunks.push(header);
        for (const [key, entryValue] of entries) {
            encodeAtom(key, chunks);
            encodeValue(entryValue, chunks);
        }
        return;
    }
    encodeAtom('nil', chunks);
}

function pack(value) {
    const chunks = [Buffer.from([VERSION])];
    encodeValue(value, chunks);
    return Buffer.concat(chunks);
}

function atomToValue(atom) {
    if (atom === 'true') return true;
    if (atom === 'false') return false;
    if (atom === 'null' || atom === 'nil' || atom === 'undefined') return null;
    return atom;
}

function unpack(input) {
    const buffer = Buffer.isBuffer(input) ? input : Buffer.from(input);
    if (buffer.length < 2 || buffer[0] !== VERSION) {
        throw new Error('Invalid ETF payload');
    }
    let offset = 1;
    function need(count) {
        if (offset + count > buffer.length) {
            throw new Error('Unexpected end of ETF payload');
        }
    }
    function readTerm() {
        need(1);
        const tag = buffer[offset++];
        switch (tag) {
            case TAGS.SMALL_INTEGER_EXT:
                need(1);
                return buffer[offset++];
            case TAGS.INTEGER_EXT: {
                need(4);
                const n = buffer.readInt32BE(offset);
                offset += 4;
                return n;
            }
            case TAGS.NEW_FLOAT_EXT: {
                need(8);
                const n = buffer.readDoubleBE(offset);
                offset += 8;
                return n;
            }
            case TAGS.FLOAT_EXT: {
                need(31);
                const n = Number(buffer.toString('latin1', offset, offset + 31).replace(/\0+$/, ''));
                offset += 31;
                return n;
            }
            case TAGS.ATOM_EXT: {
                need(2);
                const len = buffer.readUInt16BE(offset);
                offset += 2;
                need(len);
                const atom = buffer.toString('latin1', offset, offset + len);
                offset += len;
                return atomToValue(atom);
            }
            case TAGS.SMALL_ATOM_EXT: {
                need(1);
                const len = buffer[offset++];
                need(len);
                const atom = buffer.toString('latin1', offset, offset + len);
                offset += len;
                return atomToValue(atom);
            }
            case TAGS.ATOM_UTF8_EXT: {
                need(2);
                const len = buffer.readUInt16BE(offset);
                offset += 2;
                need(len);
                const atom = buffer.toString('utf8', offset, offset + len);
                offset += len;
                return atomToValue(atom);
            }
            case TAGS.SMALL_ATOM_UTF8_EXT: {
                need(1);
                const len = buffer[offset++];
                need(len);
                const atom = buffer.toString('utf8', offset, offset + len);
                offset += len;
                return atomToValue(atom);
            }
            case TAGS.NIL_EXT:
                return [];
            case TAGS.STRING_EXT: {
                need(2);
                const len = buffer.readUInt16BE(offset);
                offset += 2;
                need(len);
                const str = buffer.toString('latin1', offset, offset + len);
                offset += len;
                return str;
            }
            case TAGS.BINARY_EXT: {
                need(4);
                const len = buffer.readUInt32BE(offset);
                offset += 4;
                need(len);
                const str = buffer.toString('utf8', offset, offset + len);
                offset += len;
                return str;
            }
            case TAGS.BIT_BINARY_EXT: {
                need(5);
                const len = buffer.readUInt32BE(offset);
                offset += 5;
                need(len);
                const str = buffer.toString('utf8', offset, offset + len);
                offset += len;
                return str;
            }
            case TAGS.LIST_EXT: {
                need(4);
                const len = buffer.readUInt32BE(offset);
                offset += 4;
                const arr = [];
                for (let i = 0; i < len; i++) {
                    arr.push(readTerm());
                }
                const tail = readTerm();
                if (Array.isArray(tail) && tail.length > 0) {
                    arr.push(...tail);
                }
                return arr;
            }
            case TAGS.SMALL_TUPLE_EXT:
            case TAGS.LARGE_TUPLE_EXT: {
                let len;
                if (tag === TAGS.SMALL_TUPLE_EXT) {
                    need(1);
                    len = buffer[offset++];
                }
                else {
                    need(4);
                    len = buffer.readUInt32BE(offset);
                    offset += 4;
                }
                const arr = [];
                for (let i = 0; i < len; i++) {
                    arr.push(readTerm());
                }
                return arr;
            }
            case TAGS.MAP_EXT: {
                need(4);
                const len = buffer.readUInt32BE(offset);
                offset += 4;
                const obj = {};
                for (let i = 0; i < len; i++) {
                    const key = readTerm();
                    const value = readTerm();
                    obj[String(key)] = value;
                }
                return obj;
            }
            case TAGS.SMALL_BIG_EXT:
            case TAGS.LARGE_BIG_EXT: {
                let len;
                if (tag === TAGS.SMALL_BIG_EXT) {
                    need(1);
                    len = buffer[offset++];
                }
                else {
                    need(4);
                    len = buffer.readUInt32BE(offset);
                    offset += 4;
                }
                need(1 + len);
                const negative = buffer[offset++] === 1;
                let n = 0n;
                for (let i = len - 1; i >= 0; i--) {
                    n = (n << 8n) | BigInt(buffer[offset + i]);
                }
                offset += len;
                if (negative) {
                    n = -n;
                }
                return n >= BigInt(Number.MIN_SAFE_INTEGER) && n <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(n) : n;
            }
            default:
                throw new Error(`Unsupported ETF tag: ${tag}`);
        }
    }
    return readTerm();
}

export default { pack, unpack };
