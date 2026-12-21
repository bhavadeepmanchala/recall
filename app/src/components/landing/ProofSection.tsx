import { PROOF_STATS } from '../../data/proof'

export default function ProofSection() {
  return (
    <div className="py-16 sm:py-20">
      <div className="mx-auto max-w-landing px-4 sm:px-8">
        <dl className="grid grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-3 lg:grid-cols-6">
          {PROOF_STATS.map((item) => (
            <div key={item.label} className="flex flex-col gap-2 border-t border-line pt-4">
              <dt className="order-2 text-xs leading-relaxed text-muted">{item.label}</dt>
              <dd className="tabular order-1 font-title text-3xl text-highlight">{item.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  )
}
