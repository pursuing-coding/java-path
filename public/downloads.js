function checksum(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function zipFiles(files, folder) {
  const encoder = new TextEncoder();
  const chunks = [];
  const directory = [];
  let offset = 0;
  let directorySize = 0;
  for (const [name, content] of Object.entries(files)) {
    const filename = encoder.encode(folder + "/" + name);
    const data = encoder.encode(content);
    const crc = checksum(data);
    const header = new DataView(new ArrayBuffer(30));
    header.setUint32(0, 0x04034b50, true);
    header.setUint16(4, 20, true);
    header.setUint16(6, 0x0800, true);
    header.setUint16(12, 33, true);
    header.setUint32(14, crc, true);
    header.setUint32(18, data.length, true);
    header.setUint32(22, data.length, true);
    header.setUint16(26, filename.length, true);
    chunks.push(header.buffer, filename, data);

    const entry = new DataView(new ArrayBuffer(46));
    entry.setUint32(0, 0x02014b50, true);
    entry.setUint16(4, 20, true);
    entry.setUint16(6, 20, true);
    entry.setUint16(8, 0x0800, true);
    entry.setUint16(14, 33, true);
    entry.setUint32(16, crc, true);
    entry.setUint32(20, data.length, true);
    entry.setUint32(24, data.length, true);
    entry.setUint16(28, filename.length, true);
    entry.setUint32(42, offset, true);
    directory.push(entry.buffer, filename);
    offset += header.byteLength + filename.length + data.length;
    directorySize += entry.byteLength + filename.length;
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, directory.length / 2, true);
  end.setUint16(10, directory.length / 2, true);
  end.setUint32(12, directorySize, true);
  end.setUint32(16, offset, true);
  return new Blob([...chunks, ...directory, end.buffer], { type: "application/zip" });
}

export function download(blob, filename) {
  const anchor = document.createElement("a");
  const url = URL.createObjectURL(blob);
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export async function buildTaskManagerZip() {
  const root = new URL("./projects/task-manager/", import.meta.url);
  const files = [
    "README.md", "pom.xml", "data/tasks.tsv",
    "src/main/java/Main.java", "src/main/java/Task.java", "src/main/java/TaskStore.java",
    "src/test/java/TaskStoreTest.java"
  ];
  const contents = await Promise.all(files.map(async file => {
    const response = await fetch(new URL(file, root));
    if (!response.ok) throw new Error(file);
    return [file, await response.text()];
  }));
  return zipFiles(Object.fromEntries(contents), "task-manager");
}
