"use client";

import { useState } from "react";
import { formatEther, zeroAddress, type Address, type Hash } from "viem";
import { useConnection, useReadContracts } from "wagmi";
import { waitForTransactionReceipt } from "wagmi/actions";
import { turboVaultAbi } from "@/generated/contracts";
import { useAttributedWrite } from "@/lib/attribution";
import { refetchSoon, txUrl } from "@/lib/tx";
import { wagmiConfig } from "@/lib/wagmi";
import { useT } from "@/i18n/client";

/** Same protection as the main Turbo panel: at least 98.5 % of the shown value. */
const MIN_OUT_BPS = 9_850n;

/**
 * Shown only to people who still have money in the old Turbo vault (v1) after v2 went live:
 * withdraw it in ETH and claim the fees, then deposit into the new vault if they like.
 */
export function TurboV1Exit({ vault }: { vault: Address }) {
  const { t } = useT();
  const d = t.turbo.v1;
  const a = t.app;
  const { address } = useConnection();
  const who = address ?? zeroAddress;
  const v = { address: vault, abi: turboVaultAbi } as const;
  const write = useAttributedWrite();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hash, setHash] = useState<Hash | null>(null);

  const reads = useReadContracts({
    contracts: [
      { ...v, functionName: "balanceOf", args: [who] },
      { ...v, functionName: "claimable", args: [who] },
    ],
    query: { enabled: Boolean(address), refetchInterval: 10_000 },
  });
  const shares = (reads.data?.[0]?.result as bigint | undefined) ?? 0n;
  const owed = reads.data?.[1]?.result as readonly [bigint, bigint] | undefined;
  const value = useReadContracts({
    contracts: [{ ...v, functionName: "convertToAssets", args: [shares] }],
    query: { enabled: shares > 0n, refetchInterval: 10_000 },
  });
  const worth = (value.data?.[0]?.result as bigint | undefined) ?? 0n;
  const hasFees = Boolean(owed && owed[0] + owed[1] > 0n);

  if (!address || (shares === 0n && !hasFees)) return null;

  async function run(label: string, tx: () => Promise<Hash>) {
    setError(null);
    setBusy(label);
    try {
      const h = await tx();
      await waitForTransactionReceipt(wagmiConfig, { hash: h });
      setHash(h);
    } catch (e) {
      const err = e as { shortMessage?: string; message?: string };
      const msg = err.shortMessage ?? err.message ?? a.unknownError;
      setError(/rejected|denied/i.test(msg) ? a.cancelled : msg.split("\n")[0]);
    } finally {
      setBusy(null);
      refetchSoon(() => {
        reads.refetch();
        value.refetch();
      });
    }
  }

  return (
    <section className="card border-btc/60 p-5">
      <h2 className="font-display text-lg font-extrabold">{d.title}</h2>
      <p className="mt-1 text-sm text-muted">{d.text(Number(formatEther(worth)).toLocaleString(t.numberLocale, { maximumFractionDigits: 5 }))}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        {shares > 0n && (
          <button
            className="btn btn-primary"
            disabled={Boolean(busy)}
            onClick={() =>
              run(a.busy.withdraw, () =>
                write.mutateAsync({
                  ...v,
                  functionName: "withdrawETH",
                  args: [shares, address, address, (worth * MIN_OUT_BPS) / 10_000n],
                }),
              )
            }
          >
            {busy === a.busy.withdraw ? busy : d.withdraw}
          </button>
        )}
        {hasFees && (
          <button
            className="btn btn-ghost"
            disabled={Boolean(busy)}
            onClick={() => run(a.busy.claim, () => write.mutateAsync({ ...v, functionName: "claim", args: [address, true] }))}
          >
            {busy === a.busy.claim ? busy : d.claim}
          </button>
        )}
      </div>
      {hash && (
        <p className="mt-3 text-sm">
          <span className="font-bold text-good">✓ {d.done}</span>{" "}
          <a href={txUrl(hash)} target="_blank" rel="noopener noreferrer" className="text-xs underline">
            {a.viewTx} ↗
          </a>
        </p>
      )}
      {error && <p className="mt-2 text-xs font-semibold text-red-600">{error}</p>}
    </section>
  );
}
