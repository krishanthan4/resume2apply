"use client";

import { Star } from "lucide-react";

export function Reviews() {
  const reviews = [
    "Honestly, this platform changed how I apply to jobs. Having my tailored CVs securely generated and organized in one place is incredible.",
    "The auto-fetch connections feature for target companies is a game changer for getting referrals. Saved me so much time!",
    "Simple, fast, and generates exactly the resume format standard ATS systems love. I highly recommend it.",
    "I was tired of editing Word docs for every single job application. With this, I just tweak my master profile and export.",
    "A clean interface and very intuitive to use. The cover letter generation is completely spot-on and perfectly formatted.",
    "It’s refreshing to use a tool that focuses strictly on getting the job done without unnecessary bloat. 10/10.",
  ];

  return (
    <section className="py-24 bg-slate-50 relative border-y border-slate-100">
      <div className="max-w-6xl mx-auto px-6">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight sm:text-4xl">
            What people are saying
          </h2>
          <p className="mt-4 text-lg text-slate-500">
            A few brief thoughts from users who have streamlined their job search.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {reviews.map((text, i) => (
            <div 
              key={i} 
              className="bg-white p-8 rounded-2xl border border-slate-100 shadow-sm hover:shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] transition-all flex flex-col justify-between gap-4"
            >
              <div className="flex items-center gap-1">
                {[...Array(5)].map((_, j) => (
                  <Star key={j} className="fill-yellow-400 text-yellow-400 w-[18px] h-[18px]" />
                ))}
              </div>
              <p className="text-slate-700 leading-relaxed font-medium text-[15px]">"{text}"</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
