import React from 'react';
import { Link } from 'react-router-dom';
import { SERVICES } from '../data/companyData';
import { 
  ChartNoAxesCombined,
  MessageCircle,
  UsersRound,
  Workflow,
  Cpu, 
  Layers, 
  Sparkles, 
  ShieldCheck, 
  Smartphone, 
  Network, 
  ArrowRight, 
  Check 
} from 'lucide-react';

const iconMap = {
  ChartNoAxesCombined,
  MessageCircle,
  UsersRound,
  Workflow,
  Cpu,
  Layers,
  Sparkles,
  ShieldCheck,
  Smartphone,
  Network
};

export default function SolutionsSection() {
  return (
    <section className="capabilities py-16 sm:py-24 bg-canvas relative">
      <div className="frame">
        <div className="section-lead">
          <div>
            <p className="eyebrow"><span /> Engineering services</p>
            <h2>How we can help</h2>
          </div>
          <p>Automate day-to-day work, support customers on WhatsApp, and give your teams better tools for reporting, HR, and operations.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {SERVICES.map((service) => {
            const Icon = iconMap[service.icon] || Cpu;
            return (
              <div 
                key={service.id}
                className="group relative capability-card bg-glass-card p-6 sm:p-7 flex flex-col justify-between transition-all duration-300 hover:border-accent/40"
              >
                <div>
                  {/* Top Bar with Icon & Badge */}
                  <div className="flex items-center justify-between mb-5">
                    <div className="w-12 h-12 rounded-xl bg-accent/15 group-hover:bg-accent flex items-center justify-center text-accent group-hover:text-white transition-all duration-300 shadow-inner">
                      <Icon className="w-6 h-6" />
                    </div>
                  </div>

                  {/* Title & Description */}
                  <div className="text-xs font-semibold text-accent mb-1">{service.category}</div>
                  <h3 className="text-lg sm:text-xl font-bold text-ink mb-3 group-hover:text-accent transition-colors">
                    {service.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-copy leading-relaxed mb-6">
                    {service.description}
                  </p>

                  {/* Features List */}
                  <div className="space-y-2 mb-6">
                    {service.features.map((feature, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-xs text-copy">
                        <Check className="w-3.5 h-3.5 text-accent flex-shrink-0 mt-0.5" />
                        <span>{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Bottom Trigger */}
                <Link
                  to={`/contact?service=${encodeURIComponent(service.id)}`}
                  className="w-full pt-4 border-t border-ink/10 flex items-center justify-between text-xs font-bold text-copy group-hover:text-ink transition-colors"
                >
                  <span>Discuss your project</span>
                  <ArrowRight className="w-4 h-4 text-accent group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
