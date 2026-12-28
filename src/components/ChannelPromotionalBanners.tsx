import React from 'react';
import { ArrowRight } from 'lucide-react';
import { ChannelBannersSettings, SocialChannelBannerConfig } from '../types/database';
import { validateDestinationUrl } from '../services/adValidation';

const WhatsAppGlyph: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M16.003 3.2C8.94 3.2 3.2 8.936 3.2 15.998c0 2.495.716 4.824 1.954 6.794L3.867 28.8l6.178-1.264a12.743 12.743 0 0 0 5.958 1.466c7.064 0 12.797-5.736 12.797-12.804C28.8 8.936 23.067 3.2 16.003 3.2Z"
      fill="#16A34A"
    />
    <path
      d="M21.484 18.893c-.298-.149-1.76-.868-2.033-.968-.273-.099-.472-.149-.67.149-.199.298-.769.968-.943 1.167-.174.199-.347.224-.645.075-.298-.149-1.257-.464-2.394-1.479-.885-.789-1.483-1.763-1.656-2.061-.174-.298-.018-.459.131-.607.134-.134.298-.348.447-.522.149-.174.199-.298.298-.497.099-.199.05-.372-.025-.521-.075-.149-.67-1.614-.918-2.21-.242-.58-.488-.502-.67-.511l-.571-.01c-.199 0-.521.074-.794.372-.273.298-1.042 1.018-1.042 2.482 0 1.465 1.067 2.88 1.216 3.079.149.199 2.099 3.205 5.085 4.494.71.307 1.265.49 1.697.627.713.226 1.362.194 1.875.118.572-.085 1.76-.719 2.008-1.414.248-.695.248-1.29.174-1.414-.075-.124-.273-.199-.571-.348Z"
      fill="#FFFFFF"
    />
  </svg>
);

const TelegramGlyph: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <circle cx="16" cy="16" r="13" fill="#0088CC" />
    <path
      d="M22.25 10.42 9.48 15.34c-.87.35-.86.84-.16 1.05l3.27 1.02 7.57-4.78c.36-.22.69-.1.42.14l-6.13 5.53-.23 3.37c.33 0 .48-.15.66-.33l1.59-1.55 3.31 2.44c.61.34 1.05.16 1.2-.56l2.17-10.23c.22-.89-.34-1.3-.9-.98Z"
      fill="#FFFFFF"
    />
  </svg>
);

interface SingleChannelBannerProps {
  channel: 'whatsapp' | 'telegram';
  config: SocialChannelBannerConfig;
  previewMode?: boolean;
}

const SingleChannelBanner: React.FC<SingleChannelBannerProps> = ({
  channel,
  config,
  previewMode = false,
}) => {
  const urlCheck = validateDestinationUrl(config.url);
  const safeHref = urlCheck.valid && urlCheck.normalizedUrl ? urlCheck.normalizedUrl : undefined;
  const isWhatsApp = channel === 'whatsapp';

  const containerClass = isWhatsApp
    ? 'bg-[#00E879] text-[#00182D] shadow-[0_4px_16px_-4px_rgba(0,24,45,0.12)] hover:shadow-[0_10px_24px_-6px_rgba(0,24,45,0.18)]'
    : 'bg-[#007CB8] text-white shadow-[0_4px_16px_-4px_rgba(0,24,45,0.14)] hover:shadow-[0_10px_24px_-6px_rgba(0,24,45,0.2)]';

  const subheadingClass = isWhatsApp ? 'text-[#032542]' : 'text-white/95';

  const buttonInner = (
    <>
      <span>Follow Channel</span>
      <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
    </>
  );

  const buttonClass =
    'inline-flex items-center justify-center gap-2 px-5 py-2.5 sm:py-3 rounded-xl bg-[#00182D] hover:bg-[#032542] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[44px] w-full sm:w-auto';

  return (
    <section
      aria-label={`${config.heading} — ${config.subheading}`}
      className={`rounded-2xl px-5 py-4 sm:px-6 sm:py-5 transition-all duration-150 hover:-translate-y-0.5 ${containerClass}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-white shadow-xs flex items-center justify-center shrink-0">
            {isWhatsApp ? (
              <WhatsAppGlyph className="w-7 h-7 sm:w-8 sm:h-8" />
            ) : (
              <TelegramGlyph className="w-7 h-7 sm:w-8 sm:h-8" />
            )}
          </div>
          <div className="min-w-0">
            <h3 className="text-base sm:text-lg font-bold tracking-[-0.015em] leading-snug break-words">
              {config.heading}
            </h3>
            <p className={`text-xs sm:text-sm font-medium leading-snug mt-0.5 break-words ${subheadingClass}`}>
              {config.subheading}
            </p>
          </div>
        </div>

        {safeHref && !previewMode ? (
          <a
            href={safeHref}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClass}
          >
            {buttonInner}
          </a>
        ) : (
          <button
            type="button"
            disabled={!safeHref}
            onClick={(e) => {
              if (previewMode) e.preventDefault();
            }}
            className={`${buttonClass} disabled:opacity-60`}
          >
            {buttonInner}
          </button>
        )}
      </div>
    </section>
  );
};

interface ChannelPromotionalBannersProps {
  settings: ChannelBannersSettings;
  previewMode?: boolean;
  className?: string;
}

export const ChannelPromotionalBanners: React.FC<ChannelPromotionalBannersProps> = ({
  settings,
  previewMode = false,
  className = '',
}) => {
  const showWhatsApp = Boolean(settings.whatsapp?.enabled);
  const showTelegram = Boolean(settings.telegram?.enabled);

  if (!showWhatsApp && !showTelegram) {
    return null;
  }

  return (
    <section
      className={`space-y-3.5 ${className}`.trim()}
      aria-label="JobConnect256 Social Media Update Channels"
    >
      {showWhatsApp && (
        <SingleChannelBanner
          channel="whatsapp"
          config={settings.whatsapp}
          previewMode={previewMode}
        />
      )}
      {showTelegram && (
        <SingleChannelBanner
          channel="telegram"
          config={settings.telegram}
          previewMode={previewMode}
        />
      )}
    </section>
  );
};
