export interface ChartSpec { title: string; column: string; rows?: string; type?: string }
export function numberIn(cell: string): number | undefined
export function specOf(text: string): ChartSpec
export function chart(spec: ChartSpec, header: string[], rows: string[][]): string
export function chartProblems(markdown: string): string[]
