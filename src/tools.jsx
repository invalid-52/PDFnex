import { Merge, Scissors, LayoutGrid, Stamp } from 'lucide-react'
export const tools = [
  {
    id: 'merge',
    name: 'Merge PDFs',
    icon: Merge,
    description: 'Combine multiple PDFs in the order you choose.',
    hint: 'Add two or more files, then drag them into order.',
  },
  {
    id: 'split',
    name: 'Split PDF',
    icon: Scissors,
    description: 'Extract pages or split a file into smaller PDFs.',
    hint: 'Choose pages, define ranges or split at regular intervals.',
  },
  {
    id: 'organize',
    name: 'Organize pages',
    icon: LayoutGrid,
    description: 'Reorder, rotate, duplicate or remove pages.',
    hint: 'Arrange pages from one or more documents on a single canvas.',
  },
  {
    id: 'watermark',
    name: 'Watermark',
    icon: Stamp,
    description: 'Add your own text, color and page numbers.',
    hint: 'Style your own watermark and preview it on every page.',
  },
]
export const findTool = (id) => tools.find((t) => t.id === id)
