import { useState } from 'react'
import { Plus, Copy, Trash2, ChevronDown, ChevronUp } from 'lucide-react'
import ImageGallery from '../../components/images/ImageGallery'
import { Choices, keepFocus, NumberInput, TextInput } from '../../components/form/inputs'
import { useFields } from '../../context/FieldsContext'
import { imgSrc, num, fmtMoney, KARATS, ITEM_TYPES } from '../../utils/helpers'

const THEME = {
  gold: { name: 'ئاڵتوون', chip: 'bg-amber-600 border-amber-600', badge: 'bg-amber-600', box: 'border-amber-400' },
  silver: { name: 'زیو', chip: 'bg-slate-600 border-slate-600', badge: 'bg-slate-600', box: 'border-slate-400' }
}
const MORE_KEY = 'item_more_open'

/**
 * Step 2: the pieces. Only weight, karat, price and pictures are on the screen;
 * type, code and note are behind one button. Finished pieces are one line each.
 */
export default function ItemsStep({
  items, openId, setOpenId, currency, suggestions, autoCode, invalid, onItem, onAdd, onDuplicate, onRemove
}) {
  const { show } = useFields()
  const types = [...new Set([...(suggestions.types || []), ...ITEM_TYPES])].filter((t) => t !== 'هیتر').slice(0, 14)
  const [more, setMore] = useState(() => localStorage.getItem(MORE_KEY) === '1')

  const toggleMore = () => {
    localStorage.setItem(MORE_KEY, more ? '0' : '1')
    setMore(!more)
  }

  return (
    <div className="space-y-3">
      {items.map((item, index) =>
        item.id === openId ? (
          <OpenItem
            key={item.id}
            item={item}
            index={index}
            currency={currency}
            types={types}
            lastPrices={suggestions.lastPrices || {}}
            autoCode={autoCode(item)}
            invalid={invalid === item.id}
            more={more}
            onMore={toggleMore}
            onChange={(f, v) => onItem(item.id, f, v)}
            onDuplicate={() => onDuplicate(item.id)}
            onRemove={() => onRemove(item.id)}
          />
        ) : (
          <ItemLine
            key={item.id}
            item={item}
            index={index}
            currency={currency}
            autoCode={autoCode(item)}
            invalid={invalid === item.id}
            onOpen={() => setOpenId(item.id)}
            onRemove={() => onRemove(item.id)}
          />
        )
      )}

      <div className="flex gap-3">
        {show('item.gold') && (
          <button
            type="button"
            onClick={() => onAdd('gold')}
            className="flex-1 flex items-center justify-center gap-2 py-3 border-2 border-dashed border-amber-500 text-amber-800 bg-white hover:bg-amber-50 rounded-xl font-black text-lg"
          >
            <Plus size={20} /> ئاڵتوون
          </button>
        )}
        {show('item.silver') && (
          <button
            type="button"
            onClick={() => onAdd('silver')}
            className="flex-1 flex items-center justify-center gap-2 py-3 border-2 border-dashed border-slate-500 text-slate-800 bg-white hover:bg-slate-50 rounded-xl font-black text-lg"
          >
            <Plus size={20} /> زیو
          </button>
        )}
      </div>
    </div>
  )
}

const unitName = (item) => (item.unit === 'kg' ? 'کیلۆ' : 'گرام')

function NumberBadge({ item, index }) {
  return (
    <span
      className={`w-9 h-9 rounded-full flex items-center justify-center text-white font-black shrink-0 ${THEME[item.metal].badge}`}
    >
      {index + 1}
    </span>
  )
}

/** A finished piece in one line. */
export function ItemLine({ item, index, currency, autoCode, invalid, onOpen, onRemove }) {
  const { show } = useFields()
  const code = item.code || autoCode
  return (
    <div
      className={`bg-white rounded-xl border shadow-sm px-3 py-2 flex items-center gap-3 ${
        invalid ? 'border-red-500 ring-2 ring-red-300' : 'border-gray-200'
      } ${onOpen ? 'cursor-pointer hover:bg-gray-50' : ''}`}
      onClick={onOpen}
    >
      <NumberBadge item={item} index={index} />
      {show('item.images') && item.images[0] && (
        <img src={imgSrc(item.images[0])} className="w-11 h-11 rounded-lg object-cover border shrink-0" />
      )}
      <div className="flex-1 min-w-0 font-black text-gray-900 truncate">
        {THEME[item.metal].name}
        {show('item.karat') && item.karat ? (
          <span>
            {' '}
            <span dir="ltr">{item.karat}</span>
          </span>
        ) : null}
        {show('item.type') && item.type ? ` — ${item.type}` : ''}
        {show('item.code') && code && (
          <span className="text-sm text-gray-500 font-mono font-bold mr-3" dir="ltr">
            {code}
          </span>
        )}
      </div>
      <div className="font-black text-lg whitespace-nowrap">
        {num(item.weight) ? (
          <>
            <span className="font-mono">{num(item.weight).toLocaleString('en-US')}</span> {unitName(item)}
          </>
        ) : (
          <span className="text-red-600 text-base">کێشی نییە</span>
        )}
      </div>
      {show('item.total') && num(item.total) > 0 && (
        <div className="font-black text-green-800 whitespace-nowrap">{fmtMoney(item.total, currency)}</div>
      )}
      {onRemove && (
        <span onClick={(e) => e.stopPropagation()}>
          <IconButton onClick={onRemove} title="سڕینەوەی پارچە" icon={Trash2} red />
        </span>
      )}
    </div>
  )
}

function IconButton({ onClick, title, icon: Icon, red }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`p-2.5 rounded-lg ${red ? 'text-red-600 hover:bg-red-100' : 'text-blue-700 hover:bg-blue-100'}`}
    >
      <Icon size={18} />
    </button>
  )
}

function Segments({ options, value, onChange, active }) {
  return (
    <div className="flex bg-gray-100 rounded-lg p-1">
      {options.map(([id, label]) => (
        <button
          key={id}
          type="button"
          tabIndex={-1}
          aria-pressed={value === id}
          onMouseDown={keepFocus}
          onClick={() => value !== id && onChange(id)}
          className={`px-4 py-1.5 rounded-md font-black ${
            value === id ? `${active(id)} text-white` : 'text-gray-700 hover:bg-gray-200'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

function OpenItem({
  item, index, currency, types, lastPrices, autoCode, invalid, more, onMore, onChange, onDuplicate, onRemove
}) {
  const { show } = useFields()
  const theme = THEME[item.metal]
  const metals = ['gold', 'silver'].filter((m) => show(`item.${m}`) || item.metal === m)
  const iqd = currency !== 'USD'
  const money = iqd ? 'دینار' : '$'
  const lastPrice = lastPrices[[item.metal, item.karat, item.unit, currency].join('|')]
  const canKg = show('item.kg') || item.unit === 'kg'

  // A karat that is not in the short list stays visible as its own button
  const karats = KARATS[item.metal]
  const karatOptions = item.karat && !karats.includes(item.karat) ? [...karats, item.karat] : karats

  const extras = [
    show('item.type') && 'جۆر',
    show('item.code') && 'کۆد',
    show('item.note') && 'تێبینی'
  ].filter(Boolean)
  const summary = [show('item.type') && item.type, show('item.code') && (item.code || autoCode), show('item.note') && item.note]
    .filter(Boolean)

  return (
    <section className={`bg-white p-4 rounded-xl border-2 shadow-sm space-y-3 [@media(min-height:850px)]:p-6 [@media(min-height:850px)]:space-y-5 [@media(min-height:850px)]:[&_[inputmode]]:py-4 [@media(min-height:850px)]:[&_[inputmode]]:text-2xl ${theme.box}`}>
      <div className="flex items-center gap-3 flex-wrap">
        <NumberBadge item={item} index={index} />
        {metals.length > 1 ? (
          <Segments
            options={metals.map((m) => [m, THEME[m].name])}
            value={item.metal}
            onChange={(m) => onChange('metal', m)}
            active={(m) => THEME[m].badge}
          />
        ) : (
          <span className="text-lg font-black">{theme.name}</span>
        )}
        {show('item.karat') && (
          <Segments
            options={karatOptions.map((k) => [k, k])}
            value={item.karat}
            onChange={(k) => onChange('karat', k)}
            active={() => theme.badge}
          />
        )}
        <span className="flex-1" />
        <IconButton onClick={onRemove} title="سڕینەوەی پارچە" icon={Trash2} red />
      </div>

      <div className="flex flex-wrap gap-4 items-start">
        <div className="flex-1 min-w-52">
          <NumberInput
            label="کێش"
            required
            data-first="1"
            data-weight="1"
            invalid={invalid}
            value={item.weight}
            onChange={(v) => onChange('weight', v)}
          >
            {canKg ? (
              <Segments
                options={[
                  ['g', 'گرام'],
                  ['kg', 'کیلۆ']
                ]}
                value={item.unit}
                onChange={(u) => onChange('unit', u)}
                active={() => 'bg-gray-800'}
              />
            ) : (
              <span className="px-2 self-center text-sm font-black text-gray-700">گرام</span>
            )}
          </NumberInput>
        </div>

        {show('item.price') && (
          <div className="flex-1 min-w-44">
            <NumberInput
              label={`نرخی ${unitName(item)} (${money})`}
              money
              thousands={iqd}
              value={item.price}
              onChange={(v) => onChange('price', v)}
            />
            {lastPrice && !num(item.price) ? (
              <button
                type="button"
                tabIndex={-1}
                onMouseDown={keepFocus}
                onClick={() => onChange('price', String(lastPrice))}
                className="mt-1.5 px-3 py-1 bg-green-100 hover:bg-green-200 text-green-900 rounded-full text-sm font-bold"
              >
                دوایین نرخ: <span className="font-mono">{num(lastPrice).toLocaleString('en-US')}</span>
              </button>
            ) : null}
          </div>
        )}

        {show('item.total') && (
          <div className="flex-1 min-w-44">
            <NumberInput
              label={`بڕی پارە (${money})`}
              money
              thousands={iqd}
              value={item.total}
              onChange={(v) => onChange('total', v)}
              className="!bg-green-50 !border-green-400"
            />
          </div>
        )}

        {show('item.images') && (
          <div className="min-w-32 max-w-full">
            <span className="block text-base font-black text-gray-900 mb-1">وێنە</span>
            <ImageGallery compact images={item.images} onChange={(imgs) => onChange('images', imgs)} />
          </div>
        )}
      </div>

      {extras.length > 0 && (
        <button
          type="button"
          tabIndex={-1}
          onMouseDown={keepFocus}
          onClick={onMore}
          aria-expanded={more}
          className="flex items-center gap-1 text-sm font-bold text-gray-600 hover:text-blue-700"
        >
          {more ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          {extras.join('، ')}
          {!more && summary.length > 0 && (
            <span className="text-gray-900">
              {': '}
              {summary.map((x, i) => (
                <bdi key={i}>{(i ? ' · ' : '') + x}</bdi>
              ))}
            </span>
          )}
        </button>
      )}

      {more && extras.length > 0 && (
        <div className="space-y-3">
          {show('item.type') && (
            <Choices
              label="جۆری پارچە"
              value={item.type}
              options={types}
              onChange={(v) => onChange('type', v)}
              active={theme.chip}
            />
          )}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            {show('item.karat') && (
              <TextInput
                label={item.metal === 'gold' ? 'عەیاری تر' : 'پاکی تر'}
                value={karats.includes(item.karat) ? '' : item.karat}
                onChange={(v) => onChange('karat', v)}
                data-skip="1"
                dir="ltr"
              />
            )}
            {show('item.code') && (
              <TextInput
                label="کۆد"
                value={item.code}
                onChange={(v) => onChange('code', v.replace(/^\s+/, ''))}
                placeholder={autoCode ? `${autoCode} (خۆکار)` : ''}
                dir="ltr"
                className="font-mono"
              />
            )}
            {show('item.note') && (
              <TextInput label="تێبینی پارچە" value={item.note} onChange={(v) => onChange('note', v)} />
            )}
            <button
              type="button"
              onClick={onDuplicate}
              className="flex items-center justify-center gap-2 py-2.5 rounded-lg bg-blue-50 text-blue-800 hover:bg-blue-100 font-black"
            >
              <Copy size={18} /> کۆپیکردنی پارچە
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
