import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

type DropdownItem = { label: string; value: string };

type Props = {
  options: DropdownItem[];
  value?: string | null;
  onChange: (value: string) => void;
  placeholder?: string;
  surface?: 'muted' | 'white';
};

export default function DropdownComponent({
  options,
  value,
  onChange,
  placeholder = 'اختر المستودع...',
  surface = 'muted',
}: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedLabel = options.find((opt) => opt.value === value)?.label || placeholder;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  return (
    <div className="relative w-full" ref={dropdownRef} dir="rtl">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between gap-2 px-3.5 h-[48px] rounded-[10px] border transition-colors cursor-pointer focus:outline-none ${
          surface === 'muted' ? 'bg-[#f4f7f8]' : 'bg-white'
        } ${
          isOpen
            ? 'border-[#0f665f] ring-1 ring-[#0f665f]'
            : 'border-[#788992] hover:border-[#142c38]'
        }`}
      >
        <span
          className={`text-base font-medium truncate ${
            value ? 'text-[#142c38]' : 'text-[#788992]'
          }`}
        >
          {selectedLabel}
        </span>
        <ChevronDown
          size={18}
          className={`shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-[#0f665f]' : 'text-[#142c38]'
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute z-50 w-full mt-1.5 bg-white border border-[#dce5e9] rounded-[12px] shadow-lg max-h-[280px] overflow-auto">
          <ul className="py-1 m-0 list-none">
            {options.map((option) => (
              <li
                key={option.value}
                onClick={() => {
                  onChange(option.value);
                  setIsOpen(false);
                }}
                className={`px-4 py-2.5 text-sm cursor-pointer transition-colors ${
                  value === option.value
                    ? 'bg-[#e6f4f0] text-[#0f665f] font-semibold'
                    : 'text-[#142c38] hover:bg-[#f4f7f8]'
                }`}
              >
                {option.label}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
