import React from 'react';
import { Ban, Check, Flower2, Play } from 'lucide-react';
import { FLOWER_DESIGNS, resolveFlowerDesignId } from '../../lib/flowers';
import { FlowerBouquetArt } from '../FlowerBouquetArt';
import { FlowerOpeningAnimation } from '../FlowerOpeningAnimation';
import type { FlowerDesignId } from '../../types';

interface FlowerDesignPickerProps {
  value: FlowerDesignId;
  recipientName?: string;
  onChange: (next: FlowerDesignId) => void;
}

export function FlowerDesignPicker({
  value,
  recipientName,
  onChange,
}: FlowerDesignPickerProps) {
  const [previewing, setPreviewing] = React.useState(false);
  const resolved = resolveFlowerDesignId(value);

  return (
    <div className="pt-5 border-t border-[#FFADC9] space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-[#4A0D25] flex items-center gap-2">
            <Flower2 className="w-4 h-4 text-[#F51B6E]" />
            Animasi Bunga Saat Buka Surat{' '}
            <span className="text-xs font-normal text-[#AD3865]">(10 desain)</span>
          </p>
          <p className="text-xs text-[#AD3865] mt-0.5">
            Pilih sebuket bunga yang langsung mekar dengan kelopak melayang saat penerima membuka suratnya.
          </p>
        </div>

        {resolved !== 'none' ? (
          <button
            type="button"
            onClick={() => setPreviewing(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#FFE8F1] hover:bg-[#FFD4E5] border border-[#FF70A6] text-[#4A0D25] rounded-sm transition-colors whitespace-nowrap shrink-0"
          >
            <Play className="w-3.5 h-3.5 text-[#F51B6E]" />
            Preview Animasi
          </button>
        ) : null}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
        {FLOWER_DESIGNS.map((flower) => {
          const selected = resolved === flower.id;
          return (
            <button
              key={flower.id}
              type="button"
              onClick={() => onChange(flower.id)}
              className={`group relative flex flex-col items-center p-2.5 rounded-[3px] border text-center transition-all ${
                selected
                  ? 'border-[#F51B6E] bg-[#FFF0F6] ring-2 ring-[#F51B6E]/25 shadow-sm'
                  : 'border-[#FFADC9] bg-[#FFFFFF] hover:border-[#FF70A6] hover:bg-[#FFF7FA]'
              }`}
            >
              {selected ? (
                <span className="absolute top-1.5 right-1.5 w-4.5 h-4.5 rounded-full bg-[#F51B6E] text-white flex items-center justify-center">
                  <Check className="w-3 h-3" />
                </span>
              ) : null}
              <div
                className="w-full aspect-[4/4.2] rounded-[2px] flex items-center justify-center mb-1.5 overflow-hidden"
                style={{ backgroundColor: flower.bgTint }}
              >
                <FlowerBouquetArt
                  design={flower.id}
                  className="w-[74px] h-[80px] group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <span className="text-[11.5px] font-medium text-[#4A0D25] leading-tight">
                {flower.label}
              </span>
              <span className="text-[10px] text-[#AD3865] leading-tight mt-0.5 line-clamp-1">
                {flower.name}
              </span>
            </button>
          );
        })}

        {/* Optional No-Flower choice */}
        <button
          type="button"
          onClick={() => onChange('none')}
          className={`relative flex flex-col items-center justify-center p-2.5 rounded-[3px] border text-center transition-all ${
            resolved === 'none'
              ? 'border-[#F51B6E] bg-[#FFF0F6] ring-2 ring-[#F51B6E]/25 shadow-sm'
              : 'border-[#FFADC9] bg-[#FFFFFF] hover:border-[#FF70A6] hover:bg-[#FFF7FA]'
          }`}
        >
          {resolved === 'none' ? (
            <span className="absolute top-1.5 right-1.5 w-4.5 h-4.5 rounded-full bg-[#F51B6E] text-white flex items-center justify-center">
              <Check className="w-3 h-3" />
            </span>
          ) : null}
          <div className="w-full aspect-[4/4.2] rounded-[2px] bg-[#FFE8F1]/60 flex items-center justify-center mb-1.5">
            <Ban className="w-7 h-7 text-[#AD3865]" />
          </div>
          <span className="text-[11.5px] font-medium text-[#4A0D25] leading-tight">
            Tanpa Bunga
          </span>
          <span className="text-[10px] text-[#AD3865] leading-tight mt-0.5">
            Langsung buka surat
          </span>
        </button>
      </div>

      {previewing && resolved !== 'none' ? (
        <FlowerOpeningAnimation
          design={resolved}
          recipientName={recipientName || 'Kamu'}
          onComplete={() => setPreviewing(false)}
          durationMs={3400}
        />
      ) : null}
    </div>
  );
}
