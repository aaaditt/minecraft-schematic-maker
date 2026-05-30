// Minimal NBT encoder for Litematica .litematic files
// NBT format: https://wiki.vg/NBT

const TAG_END = 0;
const TAG_BYTE = 1;
const TAG_SHORT = 2;
const TAG_INT = 3;
const TAG_LONG = 4;
const TAG_STRING = 8;
const TAG_LIST = 9;
const TAG_COMPOUND = 10;
const TAG_LONG_ARRAY = 12;

class NbtWriter {
  private buffer: number[] = [];

  writeByte(value: number) {
    this.buffer.push(value & 0xff);
  }

  writeShort(value: number) {
    this.buffer.push((value >> 8) & 0xff, value & 0xff);
  }

  writeInt(value: number) {
    this.buffer.push(
      (value >> 24) & 0xff,
      (value >> 16) & 0xff,
      (value >> 8) & 0xff,
      value & 0xff
    );
  }

  writeLong(high: number, low: number) {
    this.writeInt(high);
    this.writeInt(low);
  }

  writeString(value: string) {
    const encoded = new TextEncoder().encode(value);
    this.writeShort(encoded.length);
    for (const b of encoded) {
      this.buffer.push(b);
    }
  }

  writeTagHeader(type: number, name: string) {
    this.writeByte(type);
    this.writeString(name);
  }

  writeCompoundTag(name: string, fn: () => void) {
    this.writeTagHeader(TAG_COMPOUND, name);
    fn();
    this.writeByte(TAG_END);
  }

  writeByteTag(name: string, value: number) {
    this.writeTagHeader(TAG_BYTE, name);
    this.writeByte(value);
  }

  writeShortTag(name: string, value: number) {
    this.writeTagHeader(TAG_SHORT, name);
    this.writeShort(value);
  }

  writeIntTag(name: string, value: number) {
    this.writeTagHeader(TAG_INT, name);
    this.writeInt(value);
  }

  writeLongTag(name: string, high: number, low: number) {
    this.writeTagHeader(TAG_LONG, name);
    this.writeLong(high, low);
  }

  writeStringTag(name: string, value: string) {
    this.writeTagHeader(TAG_STRING, name);
    this.writeString(value);
  }

  writeLongArrayTag(name: string, values: [number, number][]) {
    this.writeTagHeader(TAG_LONG_ARRAY, name);
    this.writeInt(values.length);
    for (const [high, low] of values) {
      this.writeLong(high, low);
    }
  }

  writeListTag(name: string, elementType: number, count: number, fn: () => void) {
    this.writeTagHeader(TAG_LIST, name);
    this.writeByte(elementType);
    this.writeInt(count);
    fn();
  }

  writeCompoundListElement(fn: () => void) {
    fn();
    this.writeByte(TAG_END);
  }

  toUint8Array(): Uint8Array {
    return new Uint8Array(this.buffer);
  }
}

export { NbtWriter, TAG_COMPOUND, TAG_END };
