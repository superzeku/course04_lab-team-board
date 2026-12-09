import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

const NAGER_BASE_URL = 'https://date.nager.at/api/v3';
const REQUEST_TIMEOUT_MS = 8000;
const MIN_YEAR = 2000;
const MAX_YEAR = 2100;

function sanitizeText(value, maxLen = 80) {
  const cleaned = String(value ?? '').replace(/[\p{Cc}\u202A-\u202E\u2066-\u2069]/gu, '').trim();
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen)}...` : cleaned;
}

export function validateCountryCode(raw) {
  const trimmed = raw.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(trimmed)) {
    const preview = sanitizeText(raw, 20);
    return {
      ok: false,
      error: `Country code '${preview}' is not valid. Use a 2-letter ISO 3166-1 alpha-2 code such as 'VN', 'US', or 'DE'.`,
    };
  }
  return { ok: true, value: trimmed };
}

export function validateYear(year) {
  if (!Number.isInteger(year) || year < MIN_YEAR || year > MAX_YEAR) {
    const preview = sanitizeText(year, 20);
    return {
      ok: false,
      error: `Year '${preview}' is not valid. Provide a whole year between ${MIN_YEAR} and ${MAX_YEAR} (for example, 2026).`,
    };
  }
  return { ok: true, value: year };
}

export function validateIsoDate(raw) {
  const trimmed = raw.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) {
    const preview = sanitizeText(raw, 20);
    return {
      ok: false,
      error: `Date '${preview}' is not valid. Use YYYY-MM-DD format (for example, '2026-09-02').`,
    };
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const yearCheck = validateYear(year);
  if (!yearCheck.ok) {
    return yearCheck;
  }

  const parsed = new Date(Date.UTC(year, month - 1, day));
  const validCalendarDate =
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day;

  if (!validCalendarDate) {
    const preview = sanitizeText(raw, 20);
    return {
      ok: false,
      error: `Date '${preview}' is not a real calendar date. Use a valid YYYY-MM-DD date (for example, '2026-09-02').`,
    };
  }

  return { ok: true, value: trimmed, year };
}

async function fetchPublicHolidays(countryCode, year) {
  const url = `${NAGER_BASE_URL}/PublicHolidays/${year}/${countryCode}`;
  let response;
  try {
    response = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'TimeoutError';
    return {
      ok: false,
      error: isTimeout
        ? `The Nager.Date holiday service timed out after ${REQUEST_TIMEOUT_MS / 1000}s. Please try again.`
        : `Could not reach the Nager.Date holiday service. Check your internet connection and try again.`,
    };
  }

  if (response.status === 404) {
    return {
      ok: false,
      error: `No holiday data found for country code '${countryCode}' in ${year}. Verify that '${countryCode}' is supported by Nager.Date (e.g. 'VN', 'US', 'GB', 'DE', 'JP').`,
    };
  }

  if (response.status === 204) {
    return { ok: true, holidays: [] };
  }

  if (!response.ok) {
    return {
      ok: false,
      error: `The Nager.Date holiday service returned HTTP ${response.status}. Please try again later.`,
    };
  }

  try {
    const holidays = await response.json();
    return { ok: true, holidays: Array.isArray(holidays) ? holidays : [] };
  } catch {
    return {
      ok: false,
      error: `Received an unexpected response format from Nager.Date for ${countryCode} (${year}).`,
    };
  }
}

function errorResult(message) {
  return {
    isError: true,
    content: [{ type: 'text', text: message }],
  };
}

export function createHolidaysServer() {
  const server = new McpServer({
    name: 'teamboard-holidays-mcp',
    version: '1.0.0',
  });

  server.tool(
    'list_holidays',
    'List public holidays for a given country and year using the free Nager.Date API (useful for TeamBoard sprint planning).',
    {
      countryCode: z.string().describe("2-letter ISO country code, e.g. 'VN', 'US', 'DE'"),
      year: z.number().describe('4-digit year between 2000 and 2100, e.g. 2026'),
    },
    async ({ countryCode, year }) => {
      const codeCheck = validateCountryCode(countryCode);
      if (!codeCheck.ok) {
        return errorResult(codeCheck.error);
      }

      const yearCheck = validateYear(year);
      if (!yearCheck.ok) {
        return errorResult(yearCheck.error);
      }

      const result = await fetchPublicHolidays(codeCheck.value, yearCheck.value);
      if (!result.ok) {
        return errorResult(result.error);
      }

      if (result.holidays.length === 0) {
        return {
          content: [
            {
              type: 'text',
              text: `No public holidays listed for ${codeCheck.value} in ${yearCheck.value}.`,
            },
          ],
        };
      }

      const lines = result.holidays.map(
        (h) =>
          `- ${sanitizeText(h.date, 12)}: ${sanitizeText(h.name, 80)} (${sanitizeText(h.localName, 80)})${h.global ? '' : ' [regional]'}`,
      );
      return {
        content: [
          {
            type: 'text',
            text: `Public holidays for ${codeCheck.value} in ${yearCheck.value} (${result.holidays.length} total):\n${lines.join('\n')}`,
          },
        ],
      };
    },
  );

  server.tool(
    'is_holiday',
    'Check whether a specific YYYY-MM-DD date is a public holiday in a country using the free Nager.Date API.',
    {
      countryCode: z.string().describe("2-letter ISO country code, e.g. 'VN', 'US', 'DE'"),
      date: z.string().describe("Date in YYYY-MM-DD format, e.g. '2026-09-02'"),
    },
    async ({ countryCode, date }) => {
      const codeCheck = validateCountryCode(countryCode);
      if (!codeCheck.ok) {
        return errorResult(codeCheck.error);
      }

      const dateCheck = validateIsoDate(date);
      if (!dateCheck.ok) {
        return errorResult(dateCheck.error);
      }

      const result = await fetchPublicHolidays(codeCheck.value, dateCheck.year);
      if (!result.ok) {
        return errorResult(result.error);
      }

      const matches = result.holidays.filter((h) => h.date === dateCheck.value);
      if (matches.length === 0) {
        return {
          content: [
            {
              type: 'text',
              text: `${dateCheck.value} is NOT a public holiday in ${codeCheck.value}.`,
            },
          ],
        };
      }

      const details = matches
        .map(
          (h) =>
            `${sanitizeText(h.name, 80)} (${sanitizeText(h.localName, 80)})${h.global ? '' : ' [regional]'}`,
        )
        .join('; ');
      return {
        content: [
          {
            type: 'text',
            text: `Yes, ${dateCheck.value} IS a public holiday in ${codeCheck.value}: ${details}.`,
          },
        ],
      };
    },
  );

  return server;
}

const isEntrypoint =
  process.argv[1] &&
  import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'));

if (isEntrypoint) {
  const server = createHolidaysServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
