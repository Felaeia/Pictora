import { Segmented } from '../../../components/common/Segmented'
import { formatPeso } from '../../../utils/formatters'
import { RecordManager } from './RecordManager'

const KINDS = ['packages', 'add-ons', 'client-types', 'courses'] as const
type Kind = (typeof KINDS)[number]
const LABEL: Record<Kind, string> = { packages: 'Packages', 'add-ons': 'Add-ons', 'client-types': 'Client types', courses: 'Courses' }

export function CatalogTab({ kind, onKind }: { kind: string; onKind: (k: string) => void }) {
  const current: Kind = (KINDS as readonly string[]).includes(kind) ? (kind as Kind) : 'packages'

  return (
    <div>
      <Segmented name="catalog-kind" legend="Edit" options={KINDS.map((k) => ({ value: k, label: LABEL[k] }))} value={current} onChange={onKind} />
      <div className="mt-4">
        {current === 'packages' && (
          <RecordManager
            key="packages"
            collection="packages"
            noun="package"
            fields={[
              { key: 'name', label: 'Name', type: 'text', required: true },
              { key: 'description', label: 'What is included', type: 'textarea' },
              { key: 'price', label: 'Price (pesos)', type: 'number' },
              { key: 'min_downpayment', label: 'Minimum first payment (pesos)', type: 'number', hint: 'The cashier cannot take less than this as the first payment. Use 0 for any amount.' },
              { key: 'client_types', label: 'Client types', type: 'multi', source: 'client_types', hint: 'Leave all unticked to offer it to every client type.' },
              { key: 'courses', label: 'Courses', type: 'multi', source: 'courses', hint: 'Leave all unticked to offer it to every course.' },
            ]}
            summary={(p) => `${formatPeso(Number(p.price))}${Number(p.min_downpayment) ? ` · from ${formatPeso(Number(p.min_downpayment))} to confirm` : ''}`}
          />
        )}
        {current === 'add-ons' && (
          <RecordManager
            key="add_ons"
            collection="add_ons"
            noun="add-on"
            fields={[
              { key: 'name', label: 'Name', type: 'text', required: true },
              { key: 'price', label: 'Price (pesos)', type: 'number' },
            ]}
            summary={(a) => formatPeso(Number(a.price))}
          />
        )}
        {current === 'client-types' && (
          <RecordManager
            key="client_types"
            collection="client_types"
            noun="client type"
            fields={[
              { key: 'name', label: 'Name', type: 'text', required: true },
              { key: 'requires_course', label: 'Ask for a course or strand', type: 'bool' },
            ]}
            summary={(c) => (c.requires_course ? 'Asks for a course' : 'No course needed')}
          />
        )}
        {current === 'courses' && (
          <RecordManager
            key="courses"
            collection="courses"
            noun="course"
            fields={[
              { key: 'name', label: 'Name', type: 'text', required: true },
              { key: 'code', label: 'Short code', type: 'text' },
            ]}
            summary={(c) => String(c.code || '')}
          />
        )}
      </div>
    </div>
  )
}
