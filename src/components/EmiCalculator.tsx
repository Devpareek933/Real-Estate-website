import { useMemo, useState } from 'react';
import { calculateEMI, formatINRFull } from '../lib/format.ts';

interface EmiCalculatorProps {
  propertyPrice: number;
}

export function EmiCalculator({ propertyPrice }: EmiCalculatorProps) {
  const [downPaymentPct, setDownPaymentPct] = useState(20);
  const [interestRate, setInterestRate] = useState(8.5);
  const [tenureYears, setTenureYears] = useState(20);

  const downPayment = useMemo(
    () => Math.round((propertyPrice * downPaymentPct) / 100),
    [propertyPrice, downPaymentPct],
  );
  const loanAmount = useMemo(
    () => Math.max(0, propertyPrice - downPayment),
    [propertyPrice, downPayment],
  );
  const result = useMemo(
    () => calculateEMI(loanAmount, interestRate, tenureYears),
    [loanAmount, interestRate, tenureYears],
  );

  const principalShare =
    result.totalPayment > 0
      ? Math.round((loanAmount / result.totalPayment) * 100)
      : 100;

  return (
    <section className="rounded-lg border border-[#E4E5E0] bg-[#FFFFFF] p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E4E5E0] pb-4">
        <h2 className="text-lg font-semibold text-[#14181F]">Home Loan EMI Estimator</h2>
        <span className="font-mono text-xs text-[#525B68] tabular-nums">
          Price: {formatINRFull(propertyPrice)}
        </span>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <div>
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="emi-dp" className="font-medium text-[#14181F]">
                Down Payment
              </label>
              <span className="font-mono text-xs text-[#525B68] tabular-nums">
                {downPaymentPct}% · {formatINRFull(downPayment)}
              </span>
            </div>
            <input
              id="emi-dp"
              type="range"
              min={10}
              max={60}
              step={5}
              value={downPaymentPct}
              onChange={(e) => setDownPaymentPct(Number(e.target.value))}
              className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-[#E4E5E0] accent-[#065F46]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="emi-rate" className="font-medium text-[#14181F]">
                Interest Rate (p.a.)
              </label>
              <span className="font-mono text-xs text-[#525B68] tabular-nums">
                {interestRate.toFixed(1)}%
              </span>
            </div>
            <input
              id="emi-rate"
              type="range"
              min={6.5}
              max={12.0}
              step={0.1}
              value={interestRate}
              onChange={(e) => setInterestRate(Number(e.target.value))}
              className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-[#E4E5E0] accent-[#065F46]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="emi-tenure" className="font-medium text-[#14181F]">
                Loan Tenure
              </label>
              <span className="font-mono text-xs text-[#525B68] tabular-nums">
                {tenureYears} years
              </span>
            </div>
            <input
              id="emi-tenure"
              type="range"
              min={5}
              max={30}
              step={1}
              value={tenureYears}
              onChange={(e) => setTenureYears(Number(e.target.value))}
              className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-[#E4E5E0] accent-[#065F46]"
            />
          </div>
        </div>

        <div className="flex flex-col justify-between bg-[#F7F7F4] p-5 rounded-md lg:col-span-5">
          <div>
            <p className="text-xs text-[#525B68]">Estimated Monthly EMI</p>
            <p className="mt-1 font-mono text-2xl font-medium text-[#065F46] tabular-nums">
              {formatINRFull(result.monthlyEmi)}
            </p>
          </div>

          {/* Simple proportion bar */}
          <div className="mt-4">
            <div className="flex h-2 w-full overflow-hidden rounded-sm bg-[#D8DBD4]">
              <div
                className="bg-[#065F46]"
                style={{ width: `${principalShare}%` }}
                aria-hidden="true"
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-[#525B68]">
              <span>Principal ({principalShare}%)</span>
              <span>Interest ({100 - principalShare}%)</span>
            </div>
          </div>

          <dl className="mt-4 space-y-2 border-t border-[#E4E5E0] pt-3 text-xs">
            <div className="flex justify-between gap-4">
              <dt className="text-[#525B68]">Loan Principal</dt>
              <dd className="font-mono text-[#14181F] tabular-nums">
                {formatINRFull(loanAmount)}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#525B68]">Total Interest</dt>
              <dd className="font-mono text-[#14181F] tabular-nums">
                {formatINRFull(result.totalInterest)}
              </dd>
            </div>
            <div className="flex justify-between gap-4 font-medium">
              <dt className="text-[#14181F]">Total Payable</dt>
              <dd className="font-mono text-[#14181F] tabular-nums">
                {formatINRFull(result.totalPayment)}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
