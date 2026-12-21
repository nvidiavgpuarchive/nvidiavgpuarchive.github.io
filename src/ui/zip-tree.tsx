import { ChevronRight, File, Folder, FolderOpen } from 'lucide-react'
import type { ZipFolder } from '../data/zip-tree'

// A folder tree like a file explorer's: each folder folds and unfolds
// (<details>, so it works with the keyboard and screen readers as is).
export function ZipTree({ root, open }: { root: ZipFolder; open: boolean }) {
  return <FolderContents folder={root} open={open} />
}

function FolderContents({ folder, open }: { folder: ZipFolder; open: boolean }) {
  return (
    <ul className="zip-tree">
      {folder.folders.map((child) => (
        <li key={child.name}>
          <details open={open}>
            <summary>
              <ChevronRight aria-hidden="true" className="zip-tree__chevron" size={14} />
              <Folder
                aria-hidden="true"
                className="zip-tree__icon zip-tree__icon--closed"
                size={16}
              />
              <FolderOpen
                aria-hidden="true"
                className="zip-tree__icon zip-tree__icon--open"
                size={16}
              />
              <span>{child.name}</span>
              <span className="zip-tree__count">{child.fileCount}</span>
            </summary>
            <FolderContents folder={child} open={open} />
          </details>
        </li>
      ))}
      {folder.files.map((file) => (
        <li className="zip-tree__file" key={file}>
          <File aria-hidden="true" className="zip-tree__icon" size={16} />
          <span>{file}</span>
        </li>
      ))}
    </ul>
  )
}
