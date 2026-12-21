// A zip's file listing (its entry names, one per line: "Guest_Drivers/",
// "Guest_Drivers/driver.run", ...) as a folder tree.

export type ZipFolder = { name: string; folders: ZipFolder[]; files: string[]; fileCount: number }

type Building = { folders: Map<string, Building>; files: Set<string> }

const byName = (a: string, b: string) =>
  a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })

const finish = (name: string, building: Building): ZipFolder => {
  const folders = [...building.folders]
    .sort(([a], [b]) => byName(a, b))
    .map(([folderName, child]) => finish(folderName, child))
  const files = [...building.files].sort(byName)

  return {
    name,
    folders,
    files,
    fileCount: files.length + folders.reduce((count, folder) => count + folder.fileCount, 0),
  }
}

// The listing as a tree (the root folder has no name), or null when it
// doesn't look like zip entry names, so it can be shown as it is instead.
// Folders a path implies but the listing doesn't name are added.
export function parseZipListing(lines: string[]): ZipFolder | null {
  const root: Building = { folders: new Map(), files: new Set() }

  for (const line of lines) {
    const isFolder = line.endsWith('/')
    const parts = line.slice(0, isFolder ? -1 : undefined).split('/')

    if (parts.some((part) => part === '' || part === '.' || part === '..')) {
      return null // empty, absolute ("/x") or relative ("../x") paths
    }

    let folder = root

    for (const [index, part] of parts.entries()) {
      if (index === parts.length - 1 && !isFolder) {
        if (folder.folders.has(part)) {
          return null // a name that is both a file and a folder
        }
        folder.files.add(part)
      } else {
        if (folder.files.has(part)) {
          return null
        }
        if (!folder.folders.has(part)) {
          folder.folders.set(part, { folders: new Map(), files: new Set() })
        }
        folder = folder.folders.get(part)!
      }
    }
  }

  return lines.length > 0 ? finish('', root) : null
}
