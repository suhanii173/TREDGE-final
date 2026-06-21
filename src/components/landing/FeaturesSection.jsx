import { motion } from 'framer-motion';
import { Zap, Bot, Target, Trophy, Globe, BarChart3 } from 'lucide-react';

const features = [
  {
    icon: Zap,
    title: 'Smart Carbon Calculator',
    description: 'Log your transport, energy, food, shopping, waste, and water habits in seconds and get an instant sustainability score.',
    color: 'text-yellow-400',
    bg: 'bg-yellow-400/10 border-yellow-400/20',
  },
  {
    icon: Bot,
    title: 'AI Sustainability Coach',
    description: 'Chat with TREDGE AI for personalized, practical advice on cutting your carbon footprint and building better habits.',
    color: 'text-blue-400',
    bg: 'bg-blue-400/10 border-blue-400/20',
  },
  {
    icon: Target,
    title: 'Eco Missions',
    description: 'Complete bite-sized daily and weekly challenges to earn XP, level up, and turn sustainable living into a habit.',
    color: 'text-purple-400',
    bg: 'bg-purple-400/10 border-purple-400/20',
  },
  {
    icon: Trophy,
    title: 'Global Leaderboard',
    description: 'See how your eco score and XP stack up against other eco warriors and stay motivated to climb the ranks.',
    color: 'text-amber-400',
    bg: 'bg-amber-400/10 border-amber-400/20',
  },
  {
    icon: Globe,
    title: 'Living 3D Earth',
    description: 'Watch a personal, rotating Earth heal and bloom as your eco score improves — a visual reflection of your real impact.',
    color: 'text-primary',
    bg: 'bg-primary/10 border-primary/20',
  },
  {
    icon: BarChart3,
    title: 'Progress Dashboard',
    description: 'Track XP, streaks, CO₂ saved, and recent footprint logs at a glance so you always know where you stand.',
    color: 'text-cyan-400',
    bg: 'bg-cyan-400/10 border-cyan-400/20',
  },
];

export default function FeaturesSection() {
  return (
    <section className="py-24 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-4">
            Features
          </span>
          <h2 className="font-display text-4xl font-black mb-4">
            <span className="text-foreground">Everything you need to</span>{' '}
            <span className="gradient-text">go green</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            TREDGE combines tracking, AI guidance, and gamification into one platform built for real, lasting change.
          </p>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, i) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.08 }}
                className="glass-card rounded-2xl border border-white/6 p-6 card-hover"
              >
                <div className={`w-12 h-12 rounded-xl border flex items-center justify-center mb-4 ${feature.bg}`}>
                  <Icon className={`w-6 h-6 ${feature.color}`} aria-hidden="true" />
                </div>
                <h3 className="font-display font-bold text-lg mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
