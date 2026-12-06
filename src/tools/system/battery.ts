import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { probeBattery } from '../../utils/battery-probe.js';

export const BATTERY_DOCS = `
# battery
Read the host Mac's internal battery charge as a number from 0 to 1.

Takes no arguments. A battery at 42% returns text \`0.42\` and structured content
\`{ "level": 0.42 }\`. The tool reports an error if the charge is unavailable.
`;

export const BATTERY_DOCS_MINI = 'Read host Mac battery charge (0–1).';

async function readBatteryLevel(): Promise<number | undefined> {
  try {
    const { code, stdout } = await probeBattery();
    if (code === 0 && /^(?:0\.\d{2}|1\.00)$/.test(stdout)) {
      return Number(stdout);
    }
  } catch {
    // Battery data is optional and must not interfere with a build or test result.
  }
  return undefined;
}

export async function batteryTool(): Promise<CallToolResult> {
  const level = await readBatteryLevel();
  if (level === undefined) {
    return {
      isError: true,
      content: [{ type: 'text', text: 'Host Mac battery charge is unavailable.' }],
    };
  }
  return {
    content: [{ type: 'text', text: level.toFixed(2) }],
    structuredContent: { level },
  };
}

export async function appendLowBatteryNotice(result: CallToolResult): Promise<CallToolResult> {
  const level = await readBatteryLevel();
  if (level === undefined || level >= 0.5) {
    return result;
  }
  return {
    ...result,
    content: [...result.content, { type: 'text', text: `Battery ${Math.round(level * 100)}%` }],
  };
}
