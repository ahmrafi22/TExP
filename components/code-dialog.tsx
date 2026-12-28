"use client"

import CodeGenerator from "@/components/code-generator"
import ExportDialog, { type ExportDialogProps } from "@/components/export-dialog"

export default function CodeDialog(props: ExportDialogProps) {
  return (
    <ExportDialog {...props}>
      <CodeGenerator />
    </ExportDialog>
  )
}
