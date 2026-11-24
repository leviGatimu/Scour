import { GuideMark } from '../ui/guide';
import { Icon } from '../ui/icon';

const LINES: { item: string; amount: string | null }[] = [
  { item: 'Tuition', amount: '180,000 RWF' },
  { item: 'Meals', amount: '45,000 RWF' },
  { item: 'Uniform and materials', amount: null },
];

/**
 * The home hero's illustration: how Scour reads a school's published fees. It is an example, not a catalogue
 * record, so it names no school and says so in its caption.
 */
export function FeeSheet() {
  return (
    <figure className="relative mx-auto w-full max-w-[400px] lg:mr-0">
      <GuideMark
        size={92}
        className="absolute -top-[58px] right-6 drop-shadow-[0_10px_14px_rgba(0,0,0,0.25)]"
      />
      <div className="relative rounded-[24px] bg-field p-5 text-ink sm:p-6 shadow-[0_40px_80px_-40px_rgba(0,0,0,0.7)] md:p-7">
        <p className="text-sm text-muted">Day secondary, per term</p>
        <p className="mt-0.5 font-heading text-xl font-black">What families pay</p>
        <dl className="mt-5 grid gap-px overflow-hidden rounded-[14px] bg-line">
          {LINES.map((l) => (
            <div
              key={l.item}
              className={`flex items-center justify-between gap-4 px-4 py-3 text-sm ${l.amount ? 'bg-field' : 'bg-warn-bg'}`}
            >
              <dt className={l.amount ? 'text-muted' : 'font-bold text-warn-ink'}>{l.item}</dt>
              <dd className="text-right font-bold whitespace-nowrap">
                {l.amount ?? (
                  <span className="inline-flex items-center gap-1.5 text-warn-ink">
                    <Icon name="question" className="size-4" /> Not published
                  </span>
                )}
              </dd>
            </div>
          ))}
        </dl>
        <div className="mt-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-t-2 border-dashed border-line pt-4">
          <div>
            <p className="text-xs text-muted">Compulsory total</p>
            <p className="font-heading text-[24px] leading-tight font-black whitespace-nowrap sm:text-[26px]">
              225,000 RWF
            </p>
            <p className="text-xs text-muted">plus one fee not published</p>
          </div>
          <span className="rounded-[8px] bg-warn-bg px-2.5 py-1 text-xs font-bold whitespace-nowrap text-warn-ink">
            Not confirmed
          </span>
        </div>
        <p className="mt-4 rounded-[12px] bg-soft px-3.5 py-2.5 text-[13px] leading-5 text-teal-deep">
          Ask the school about uniform and materials before you compare totals.
        </p>
      </div>
      <figcaption className="mt-4 text-center text-[13px] text-white/75">
        An example. A missing fee is never counted as free.
      </figcaption>
    </figure>
  );
}
