import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, X } from 'lucide-react';
import { CAREER_ARTICLES } from '../data/constants';
import { CareerArticle } from '../types/database';
import { ResilientImage } from '../components/ResilientImage';
import { useApp } from '../context/AppContext';
import { BRAND } from '../config/brand';

export const CareerAdvicePage: React.FC = () => {
  const { navigate } = useApp();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeArticle, setActiveArticle] = useState<CareerArticle | null>(null);

  useEffect(() => {
    if (!activeArticle) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveArticle(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeArticle]);

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(CAREER_ARTICLES.map((a) => a.category)))],
    []
  );

  const filteredArticles = useMemo(() => {
    if (selectedCategory === 'All') return CAREER_ARTICLES;
    return CAREER_ARTICLES.filter((a) => a.category === selectedCategory);
  }, [selectedCategory]);

  return (
    <div>
      {/* Full-Bleed Dark Navy Header */}
      <section className="bg-[#00182D] text-white py-8 sm:py-10 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="type-eyebrow text-[#00E879]">
              {BRAND.name} Career Journal
            </p>
            <h1 className="type-page-title text-white mt-1.5">
              Practical Career Advice for Uganda’s Workforce
            </h1>
            <p className="type-body text-slate-300 mt-2 max-w-2xl">
              Actionable guides on structuring standout CVs, excelling in competency interviews, and
              benchmarking compensation across East Africa.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-300 shrink-0">
            <BookOpen className="w-4 h-4 text-[#00E879]" />
            <span className="font-semibold text-white tabular-nums">
              {CAREER_ARTICLES.length}
            </span>
            <span>editorial guides</span>
          </div>
        </div>
      </section>

      {/* Secondary Band: Category Filter Tabs */}
      <section className="bg-[#EAF0F4] border-b border-slate-200/80 py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === cat
                  ? 'bg-[#00182D] text-[#00E879]'
                  : 'bg-white border border-slate-200 text-slate-700 hover:border-[#00182D] hover:text-[#00182D]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Main Articles Grid */}
      <section className="bg-[#F3F6F8] py-8 sm:py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredArticles.map((article) => (
              <article
                key={article.id}
                onClick={() => setActiveArticle(article)}
                className="bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden hover:border-[#00182D] hover:shadow-md transition-all cursor-pointer flex flex-col"
              >
                <div className="aspect-[16/9] w-full overflow-hidden bg-[#EAF0F4]">
                  <ResilientImage
                    src={article.imageUrl}
                    alt={article.title}
                    className="w-full h-full object-cover"
                    fallbackTitle={article.title}
                  />
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-[#047857]">{article.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{article.publishedAt}</span>
                      <span aria-hidden="true">·</span>
                      <span>{article.readTime}</span>
                    </div>

                    <h2 className="type-card-title text-lg text-[#00182D] mt-2 leading-snug">
                      {article.title}
                    </h2>
                    <p className="type-support text-slate-600 mt-2.5">
                      {article.excerpt}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-[#00182D]">{article.author}</p>
                      <p className="text-slate-500">{article.authorRole}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#047857]">
                      Read Article <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom Seeker CTA Strip */}
      <section className="bg-[#032542] text-white py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="type-section-title text-white">
              Put these insights to work on your next application
            </h2>
            <p className="type-support text-slate-300 mt-1">
              Update your {BRAND.name} CV profile and explore verified openings across Uganda.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/jobs')}
              className="px-5 py-2.5 rounded-lg bg-[#00E879] hover:bg-[#00D16D] text-[#00182D] type-btn transition-colors whitespace-nowrap shrink-0"
            >
              Browse Open Roles
            </button>
            <button
              type="button"
              onClick={() => navigate('/register/seeker')}
              className="px-5 py-2.5 rounded-lg bg-[#00182D] hover:bg-white/10 border border-white/15 text-white type-btn transition-colors whitespace-nowrap shrink-0"
            >
              Create Seeker Profile
            </button>
          </div>
        </div>
      </section>

      {/* Article Reader Modal */}
      {activeArticle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#00182D]/70 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="article-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveArticle(null);
          }}
        >
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[88vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-white/95 backdrop-blur-xs px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <span className="text-xs font-bold text-[#047857]">{activeArticle.category}</span>
              <button
                type="button"
                onClick={() => setActiveArticle(null)}
                aria-label="Close article"
                className="p-1.5 rounded-lg text-slate-500 hover:text-[#00182D] hover:bg-[#EAF0F4]"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="p-6 sm:p-8 space-y-5">
              <h2 id="article-modal-title" className="type-page-title text-[#00182D]">
                {activeArticle.title}
              </h2>
              <p className="text-xs text-slate-500">
                By <strong className="font-semibold text-[#00182D]">{activeArticle.author}</strong> ·{' '}
                {activeArticle.authorRole} · {activeArticle.readTime}
              </p>
              <div className="aspect-[16/9] rounded-xl overflow-hidden">
                <ResilientImage
                  src={activeArticle.imageUrl}
                  alt={activeArticle.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="space-y-4 type-body text-slate-700">
                {activeArticle.content.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>
              <div className="pt-6 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setActiveArticle(null);
                    navigate('/jobs');
                  }}
                  className="px-5 py-2.5 rounded-lg bg-[#00E879] hover:bg-[#00D16D] text-[#00182D] type-btn"
                >
                  Browse Related Jobs
                </button>
                <button
                  type="button"
                  onClick={() => setActiveArticle(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-[#00182D]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
