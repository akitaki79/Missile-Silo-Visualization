const plain = new Intl.NumberFormat('en-US')
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })

/**
 * Tick formatter for a count axis whose largest value is `max`. One notation per axis:
 * full numbers ("1,000", "750") up to 9,999, compact ("20K", "15K") beyond, so labels
 * fit the fixed y-axis gutter without mixing "1K" and "750" on the same axis.
 */
export function countAxisFormatter(max: number): (n: number) => string {
  const fmt = max >= 10_000 ? compact : plain
  return (n) => fmt.format(n)
}
