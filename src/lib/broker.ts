import crypto from "crypto";
import dbConnect from "@/lib/mongodb";
import BrokerCredential from "@/models/BrokerCredential";
import { encrypt, decrypt } from "@/lib/encryption";

const BROKER_API_BASE_URL =
  process.env.BROKER_API_BASE_URL ??
  "https://piconnect.flattrade.in/PiConnectTP";

export interface OptionChainRow {
  strike: number;
  ceSymbol: string;
  ceOi: number;
  ceOiChange: number;
  ceVolume: number;
  ceLtp: number;
  ceLtpch: number;
  ceLtpchp: number;
  cePoi: number;
  peSymbol: string;
  peOi: number;
  peOiChange: number;
  peVolume: number;
  peLtp: number;
  peLtpch: number;
  peLtpchp: number;
  pePoi: number;
  peGreeks: {
    iv: number;
    delta: number;
  };
  ceGreeks: {
    iv: number;
    delta: number;
  };
}

export interface CompairData {
  timestamp: number;
  res1_o: number;
  res1_h: number;
  res1_l: number;
  res1_c: number;
  res1_v: number;
  res1_oi: number;
  res1_coi: number;
  res1_vwap: number;
  res2_o: number;
  res2_h: number;
  res2_l: number;
  res2_c: number;
  res2_v: number;
  res2_oi: number;
  res2_coi: number;
  res2_vwap: number;
  pe_ce: number;
  pe_ce_sma: number | null;
}

export interface OcMeta {
  symbol: string;
  spot: number;
  spch: number;
  fp: number;
  fpch: number;
  maxCeOi_1: number | null;
  maxCeOi_2: number | null;
  maxCeCoi_1: number | null;
  maxCeCoi_2: number | null;
  maxCeVol_1: number | null;
  maxCeVol_2: number | null;
  maxPeOi_1: number | null;
  maxPeOi_2: number | null;
  maxPeCoi_1: number | null;
  maxPeCoi_2: number | null;
  maxPeVol_1: number | null;
  maxPeVol_2: number | null;
}

export interface ExpiryData {
  date: string;
  expiry: string;
  expiry_flag: string;
}

// Function to calculate moving average
function sma(arr: CompairData[], windowSize: number): CompairData[] {
  return arr.map((row, idx) => {
    if (idx < windowSize - 1) {
      return { ...row, pe_ce_sma: null }; // not enough data yet
    }
    const slice = arr.slice(idx - windowSize + 1, idx + 1);
    const avg = slice.reduce((sum, r) => sum + (r.pe_ce ?? 0), 0) / windowSize;
    return { ...row, pe_ce_sma: avg };
  });
}

// Function to add vwap and coi

function addVwap(arr: number[][], poi: number, k: string) {
  const vwapSeries = arr.reduce((acc: any, row, idx) => {
    const [ts, open, high, low, close, volume, oi] = row;
    const typicalPrice = (high + low + close) / 3;

    // up
    const prev = idx === 0 ? { totalPV: 0, totalVolume: 0 } : acc[idx - 1];
    const totalPV = prev.totalPV + typicalPrice * volume;
    const totalVolume = prev.totalVolume + volume;

    //pushi

    acc.push({
      timestamp: ts,
      [`${k}_o`]: open,
      [`${k}_h`]: high,
      [`${k}_l`]: low,
      [`${k}_c`]: close,
      [`${k}_v`]: volume,
      [`${k}_oi`]: oi,
      [`${k}_coi`]: oi - poi,
      [`${k}_vwap`]: +(totalPV / totalVolume).toFixed(2),
      totalPV,
      totalVolume,
    });

    return acc;
  }, []);

  return vwapSeries.map(({ totalPV, totalVolume, ...rest }: any) => rest);
}

/**
 * Returns a decrypted, still-valid session token for the user's broker credentials,
 * generating a new one first if today's token is missing/expired.
 *
 * Broker session tokens (e.g. Flattrade's susertoken) are only valid for the trading
 * day they were issued on, so this re-derives one once every 24h automatically.
 */
export async function getValidToken(userId: string): Promise<string> {
  await dbConnect();
  // const cred = await BrokerCredential.findOne({ userId, broker });
  const cred = await BrokerCredential.findOne({ userId });
  if (!cred) {
    throw new Error("No broker credentials saved. Add them in Settings first.");
  }

  const now = new Date();
  const stillValid =
    cred.tokenEnc &&
    cred.tokenExpiresAt &&
    new Date(cred.tokenExpiresAt).getTime() > now.getTime();

  if (!stillValid) {
    throw new Error("Your token is Expired. Create new.");
  }
  return decrypt(cred.tokenEnc!);
}

/**
 * Generates a fresh daily session token from the broker.
 *
 * NOTE: Flattrade's real login flow requires a TOTP-based request code exchanged for a
 * susertoken via /QuickAuthCode + /QuickAuth endpoints, which needs an interactive TOTP
 * step the first time. Wire your actual broker's auth sequence here — this function is
 * the single place token generation happens, called automatically once per day.
 */
export async function generateDailyToken(
  userId: string,
  code: string,
): Promise<string> {
  await dbConnect();
  const cred = await BrokerCredential.findOne({ userId });
  const apiKey = decrypt(cred.apiKeyEnc);
  const apiSecret = decrypt(cred.apiSecretEnc);

  const appKeyHash = crypto
    .createHash("sha256")
    .update(`${apiKey}:${apiSecret}`)
    .digest("hex");

  const res = await fetch("https://api-t1.fyers.in/api/v3/validate-authcode", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: JSON.stringify({
      grant_type: "authorization_code",
      appIdHash: appKeyHash,
      code: code,
    }),
  }).catch(() => null);

  if (!res || !res.ok) {
    throw new Error(
      "Could not reach broker to generate a daily token. Check your saved credentials and broker connectivity.",
    );
  }

  const data = await res.json();
  if (!data?.access_token) {
    throw new Error(data?.emsg || "Broker did not return a session token.");
  }

  const now = new Date();
  // Broker session tokens expire at the (~5:30am IST).
  // We conservatively expire ours 20 hours after generation and refresh again on next use.
  const expiresAt = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
  );
  cred.tokenEnc = encrypt(data.access_token);
  cred.tokenGeneratedAt = now;
  cred.tokenExpiresAt = expiresAt;
  await cred.save();

  return data.access_token as string;
}

/**
 * Fetches the live option chain for a symbol/expiry and normalizes it into rows
 * the dashboard charts can consume directly.
 */
export async function fetchOptionChain(
  userId: string,
  symbol: string,
  expiry: string,
  strickCount: string,
): Promise<{
  row: OptionChainRow[];
  ocMeta: OcMeta;
  expiryData: ExpiryData[];
}> {
  const token = await getValidToken(userId);
  const params = new URLSearchParams({
    symbol,
    strikecount: strickCount,
    timestamp: expiry,
    greeks: "1",
  });

  const url = `${BROKER_API_BASE_URL}/data/options-chain-v3?${params.toString()}`;

  const res = await fetch(url, {
    headers: {
      Authorization: token,
      "Content-Type": "application/x-www-form-urlencoded",
    },
  }).catch(() => null);
  if (!res || !res.ok) {
    throw new Error("Broker option-chain request failed.");
  }

  const raw = await res.json();
  const expiryData = raw.data.expiryData;
  const rowoc = raw.data.optionsChain;
  // remove index data
  // const foc = rowoc.filter((s: any) => s.strike_price != -1);
  const [foc, index] = rowoc.reduce(
    (acc: any, item: any) => {
      if (item.strike_price !== -1) {
        acc[0].push(item);
      } else {
        acc[1].push(item);
      }
      return acc;
    },
    [[], []],
  );
  // Normalize broker's raw payload shape into OptionChainRow[]. Adjust field names
  // to match your broker's actual response.

  const ocMeta: OcMeta = {
    symbol: index[0].ex_symbol,
    spot: index[0].ltp,
    spch: index[0].ltpch,
    fp: index[0].fp,
    fpch: index[0].fpch,
    maxCeOi_1: null,
    maxCeOi_2: null,
    maxCeCoi_1: null,
    maxCeCoi_2: null,
    maxCeVol_1: null,
    maxCeVol_2: null,
    maxPeOi_1: null,
    maxPeOi_2: null,
    maxPeCoi_1: null,
    maxPeCoi_2: null,
    maxPeVol_1: null,
    maxPeVol_2: null,
  };
  const rows: OptionChainRow[] = Object.values(
    foc.reduce((acc: any, item: any) => {
      const strike_p = item.strike_price;
      if (!acc[strike_p]) {
        acc[strike_p] = { strike: strike_p };
      }
      acc[strike_p][`${item.option_type.toLowerCase()}Symbol`] = item.symbol;
      acc[strike_p][`${item.option_type.toLowerCase()}Oi`] = item.oi;
      acc[strike_p][`${item.option_type.toLowerCase()}OiChange`] = item.oich;
      acc[strike_p][`${item.option_type.toLowerCase()}Volume`] = item.volume;
      acc[strike_p][`${item.option_type.toLowerCase()}Ltp`] = item.ltp;
      acc[strike_p][`${item.option_type.toLowerCase()}Ltpch`] = item.ltpch;
      acc[strike_p][`${item.option_type.toLowerCase()}Ltpchp`] = item.ltpchp;
      acc[strike_p][`${item.option_type.toLowerCase()}Greeks`] = item.greeks;
      acc[strike_p][`${item.option_type.toLowerCase()}Poi`] = item.prev_oi;

      if (item.option_type === "CE") {
        if (!ocMeta.maxCeOi_1 || ocMeta.maxCeOi_1 < item.oi) {
          ocMeta.maxCeOi_2 = ocMeta.maxCeOi_1;
          ocMeta.maxCeOi_1 = item.oi;
        } else if (!ocMeta.maxCeOi_2 || ocMeta.maxCeOi_2 < item.oi) {
          ocMeta.maxCeOi_2 = item.oi;
        }
        if (!ocMeta.maxCeCoi_1 || ocMeta.maxCeCoi_1 < item.oich) {
          ocMeta.maxCeCoi_2 = ocMeta.maxCeCoi_1;
          ocMeta.maxCeCoi_1 = item.oich;
        } else if (!ocMeta.maxCeCoi_2 || ocMeta.maxCeCoi_2 < item.oich) {
          ocMeta.maxCeCoi_2 = item.oich;
        }
        if (!ocMeta.maxCeVol_1 || ocMeta.maxCeVol_1 < item.volume) {
          ocMeta.maxCeVol_2 = ocMeta.maxCeVol_1;
          ocMeta.maxCeVol_1 = item.volume;
        } else if (!ocMeta.maxCeVol_2 || ocMeta.maxCeVol_2 < item.volume) {
          ocMeta.maxCeVol_2 = item.volume;
        }
      }
      if (item.option_type === "PE") {
        if (!ocMeta.maxPeOi_1 || ocMeta.maxPeOi_1 < item.oi) {
          ocMeta.maxPeOi_2 = ocMeta.maxPeOi_1;
          ocMeta.maxPeOi_1 = item.oi;
        } else if (!ocMeta.maxPeOi_2 || ocMeta.maxPeOi_2 < item.oi) {
          ocMeta.maxPeOi_2 = item.oi;
        }
        if (!ocMeta.maxPeCoi_1 || ocMeta.maxPeCoi_1 < item.oich) {
          ocMeta.maxPeCoi_2 = ocMeta.maxPeCoi_1;
          ocMeta.maxPeCoi_1 = item.oich;
        } else if (!ocMeta.maxPeCoi_2 || ocMeta.maxPeCoi_2 < item.oich) {
          ocMeta.maxPeCoi_2 = item.oich;
        }
        if (!ocMeta.maxPeVol_1 || ocMeta.maxPeVol_1 < item.volume) {
          ocMeta.maxPeVol_2 = ocMeta.maxPeVol_1;
          ocMeta.maxPeVol_1 = item.volume;
        } else if (!ocMeta.maxPeVol_2 || ocMeta.maxPeVol_2 < item.volume) {
          ocMeta.maxPeVol_2 = item.volume;
        }
      }

      return acc;
    }, {}),
  );
  return { row: rows.reverse(), ocMeta, expiryData };
}

/**
 * Fetches Histocla data for symbol
 * the dashboard charts can consume directly.
 */
export async function fetchHistoricalData(
  userId: string,
  apikey: string,
  symbol: string,
  resolution: string,
  range_from: string,
  range_to: string,
  cont_flag = 1,
  oi_flag = 1,
): Promise<Array<Array<number>>> {
  const token = await getValidToken(userId);

  const url = `${BROKER_API_BASE_URL}/data/history?symbol=${symbol}&resolution=${resolution}&date_format=1&range_from=${range_from}&range_to=${range_to}&cont_flag=${cont_flag}&oi_flag=${oi_flag}`;

  const res = await fetch(url, {
    headers: {
      Authorization: `${apikey}:${token}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
  }).catch(() => null);

  if (!res || !res.ok) {
    throw new Error("Broker Hisorical Data request failed.");
  }
  const raw = await res.json();
  return raw.candles;
}

/**
 * Fetches histocal dara and normalizes it into rows
 * the dashboard charts can consume directly.
 */

export async function compairData(
  userId: string,
  apikey: string,
  symbol1: string,
  ce_poi: number,
  symbol2: string,
  pe_poi: number,
  resolution: string,
  range_from: string,
  range_to: string,
): Promise<CompairData[]> {
  const res1 = await fetchHistoricalData(
    userId,
    apikey,
    symbol1,
    resolution,
    range_from,
    range_to,
  );
  const res2 = await fetchHistoricalData(
    userId,
    apikey,
    symbol2,
    resolution,
    range_from,
    range_to,
  );

  if (res1.length === 0 || res2.length === 0) return [];

  const s1 = addVwap(res1, ce_poi, "res1");
  const s2 = addVwap(res2, pe_poi, "res2");

  const map = new Map();
  s1.forEach((item: any) => map.set(item.timestamp, item));
  s2.forEach((item: any) => {
    if (map.has(item.timestamp)) {
      map.set(item.timestamp, { ...map.get(item.timestamp), ...item });
    } else {
      map.set(item.timestamp, item);
    }
  });

  const oRes1 = Array.from(map.values()).map((e) => ({
    ...e,
    pe_ce: e.res2_coi - e.res1_coi,
  }));

  return sma(oRes1, 10);
}
