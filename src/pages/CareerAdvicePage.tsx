import React, { useMemo, useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { CAREER_ARTICLES } from '../data/constants';
import { CareerArticle } from '../types/database';
import { ResilientImage } from '../components/ResilientImage';
import { AdSlot } from '../components/AdSlot';
import { useApp } from '../context/AppContext';

export const CareerAdvicePage: React.FC = () => {
  const { navigate } = useApp();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeArticle, setActiveArticle] = useState<CareerArticle | null>(null);

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(CAREER_ARTICLES.map((a) => a.category)))],
    []
  );

  const filteredArticles = useMemo(() => {
    if (selectedCategory === 'All') return CAREER_ARTICLES;
    return CAREER_ARTICLES.filter((a) => a.category === selectedCategory);
  }, [selectedCategory]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="bg-[#102A43] rounded-2xl p-6 sm:p-10 text-white mb-8">
        <p className="text-xs font-semibold text-[#08A66A] uppercase tracking-wider">
          JobConnect Career Journal
        </p>
        <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight mt-2">
          Practical Career Advice for Uganda’s Workforce
        </h1>
        <p className="text-sm sm:text-base text-slate-300 mt-2 max-w-2xl">
          Actionable guides on structuring standout CVs, excelling in competency interviews, and
          benchmarking compensation across East Africa.
        </p>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 mb-8">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              selectedCategory === cat
                ? 'bg-[#102A43] text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-300'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <AdSlot placement="career_news" className="mb-8" />

      {/* Articles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {filteredArticles.map((article) => (
          <article
            key={article.id}
            onClick={() => setActiveArticle(article)}
            className="bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-md transition-all cursor-pointer flex flex-col"
          >
            <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100">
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
                  <span className="font-semibold text-[#08A66A]">{article.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{article.publishedAt}</span>
                  <span aria-hidden="true">·</span>
                  <span>{article.readTime}</span>
                </div>

                <h2 className="font-display text-xl font-bold text-[#102A43] mt-2 leading-snug">
                  {article.title}
                </h2>
                <p className="text-sm text-slate-600 mt-3 leading-relaxed">{article.excerpt}</p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-[#102A43]">{article.author}</p>
                  <p className="text-slate-500">{article.authorRole}</p>
                </div>
                <span className="inline-flex items-center gap-1 font-semibold text-[#08A66A]">
                  Read Article <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Article Reader Modal */}
      {activeArticle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#102A43]/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[88vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-white/95 backdrop-blur-xs px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <span className="text-xs font-semibold text-[#08A66A]">{activeArticle.category}</span>
              <button
                type="button"
                onClick={() => setActiveArticle(null)}
                aria-label="Close article"
                className="p-1.5 rounded-lg text-slate-400 hover:text-[#102A43] hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 sm:p-8 space-y-5">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102A43] leading-tight">
                {activeArticle.title}
              </h2>
              <p className="text-xs text-slate-500">
                By <strong className="text-[#102A43]">{activeArticle.author}</strong> ·{' '}
                {activeArticle.authorRole} · {activeArticle.readTime}
              </p>
              <div className="aspect-[16/9] rounded-xl overflow-hidden">
                <ResilientImage
                  src={activeArticle.imageUrl}
                  alt={activeArticle.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="space-y-4 text-sm sm:text-base text-slate-700 leading-relaxed">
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
                  className="px-5 py-2.5 rounded-lg bg-[#08A66A] hover:bg-[#068957] text-white text-sm font-semibold"
                >
                  Browse Related Jobs
                </button>
                <button
                  type="button"
                  onClick={() => setActiveArticle(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-[#102A43]"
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
