import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, Car, Home, ShoppingBag, Trash2, Droplets, ChevronRight, ChevronLeft, CheckCircle2, Leaf } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';
import { calculateLevelFromXP, calculateStreak } from '@/lib/gamification';

// Average daily carbon footprint baseline (kg CO2), used both to score a
// day's emissions out of 100 and to measure CO2 "saved" relative to it.
const AVERAGE_DAILY_CO2_KG = 25;
// XP earned for completing the calculator once per day.
const CALCULATOR_COMPLETION_XP = 25;

const steps = [
  { id: 'transport', label: 'Transport', icon: Car, color: 'text-yellow-400' },
  { id: 'energy', label: 'Energy', icon: Home, color: 'text-blue-400' },
  { id: 'food', label: 'Food', icon: Leaf, color: 'text-green-400' },
  { id: 'shopping', label: 'Shopping', icon: ShoppingBag, color: 'text-purple-400' },
  { id: 'waste', label: 'Waste', icon: Trash2, color: 'text-red-400' },
  { id: 'water', label: 'Water', icon: Droplets, color: 'text-cyan-400' },
];

const transportModes = ['car_petrol', 'car_electric', 'motorbike', 'bus', 'train', 'bicycle', 'walk'];
const dietTypes = ['omnivore', 'flexitarian', 'vegetarian', 'vegan'];
const shoppingFreqs = ['never', 'rarely', 'monthly', 'weekly', 'daily'];

function calcEmissions(data) {
  const transportFactors = { car_petrol: 0.21, car_electric: 0.06, motorbike: 0.11, bus: 0.09, train: 0.04, bicycle: 0, walk: 0 };
  const dietFactors = { omnivore: 7.2, flexitarian: 5.0, vegetarian: 3.8, vegan: 2.5 };
  const shoppingFactors = { never: 0, rarely: 0.5, monthly: 1.2, weekly: 2.8, daily: 5.0 };

  const transport = (transportFactors[data.transport_mode] || 0.21) * (data.km_driven || 0);
  const electricity = (data.kwh_used || 0) * 0.233;
  const food = dietFactors[data.diet_type] || 7.2;
  const shopping = shoppingFactors[data.shopping_frequency] || 1.2;
  const waste = (data.waste_kg || 0) * 0.5;
  const water = (data.water_liters || 0) * 0.001;
  const total = transport + electricity + food + shopping + waste + water;
  const score = Math.max(0, Math.min(100, Math.round(100 - (total / AVERAGE_DAILY_CO2_KG) * 100)));
  return { transport, electricity, food, shopping, waste, water, total, score };
}

export default function Calculator() {
  const { currentUser, refreshUser } = useAuth();
  const [step, setStep] = useState(0);
  const [data, setData] = useState({
    transport_mode: 'car_petrol', km_driven: 20,
    kwh_used: 10, diet_type: 'omnivore', shopping_frequency: 'monthly',
    waste_kg: 2, water_liters: 150,
  });
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);
  const [results, setResults] = useState(null);
  const [saveError, setSaveError] = useState('');

  const set = (key, val) => setData(prev => ({ ...prev, [key]: val }));

  const handleFinish = async () => {
    const emissions = calcEmissions(data);
    setResults(emissions);
    setSaveError('');
    if (!currentUser) { setDone(true); return; }
    setSaving(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      await base44.entities.FootprintRecord.create({
        user_id: currentUser.id, date: today,
        transport_emissions: +emissions.transport.toFixed(2),
        electricity_emissions: +emissions.electricity.toFixed(2),
        food_emissions: +emissions.food.toFixed(2),
        shopping_emissions: +emissions.shopping.toFixed(2),
        waste_emissions: +emissions.waste.toFixed(2),
        water_emissions: +emissions.water.toFixed(2),
        total_daily: +emissions.total.toFixed(2),
        sustainability_score: emissions.score,
        ...data,
      });
      // Update user stats
      const newScore = Math.round(((currentUser.eco_score || 50) + emissions.score) / 2);
      const newXP = (currentUser.xp || 0) + CALCULATOR_COMPLETION_XP;
      const newLevel = calculateLevelFromXP(newXP);
      const newStreak = calculateStreak(currentUser.last_activity_date, currentUser.streak_days, today);
      // CO₂ saved = how much less than the average daily baseline
      const co2SavedToday = Math.max(0, +(AVERAGE_DAILY_CO2_KG - emissions.total).toFixed(2));
      await base44.auth.updateMe({
        eco_score: newScore,
        xp: newXP,
        level: newLevel,
        streak_days: newStreak,
        last_activity_date: today,
        total_co2_saved: +((currentUser.total_co2_saved || 0) + co2SavedToday).toFixed(2),
      });
      await refreshUser();
      setDone(true);
    } catch (error) {
      console.error('Failed to save footprint record:', error);
      setSaveError("We couldn't save your results. Please check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  if (done && results) {
    return (
      <div className="min-h-screen pt-20 pb-12 px-4 flex items-center justify-center">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="max-w-lg w-full glass-card rounded-2xl border border-white/8 p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-8 h-8 text-primary" aria-hidden="true" />
          </div>
          <h2 className="font-display text-3xl font-black mb-2 gradient-text">Your Results</h2>
          <p className="text-muted-foreground mb-6">Daily Carbon Footprint</p>

          <div className="text-6xl font-display font-black gradient-text mb-2">{results.total.toFixed(1)}</div>
          <div className="text-muted-foreground mb-2">kg CO₂ / day</div>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary font-semibold mb-8">
            <Leaf className="w-4 h-4" aria-hidden="true" /> Eco Score: {results.score}/100
          </div>

          <div className="grid grid-cols-3 gap-3 mb-8">
            {[
              { label: 'Transport', val: results.transport },
              { label: 'Energy', val: results.electricity },
              { label: 'Food', val: results.food },
              { label: 'Shopping', val: results.shopping },
              { label: 'Waste', val: results.waste },
              { label: 'Water', val: results.water },
            ].map(item => (
              <div key={item.label} className="glass rounded-xl p-3 border border-white/6">
                <div className="text-lg font-bold text-foreground">{item.val.toFixed(1)}</div>
                <div className="text-xs text-muted-foreground">{item.label}</div>
              </div>
            ))}
          </div>

          <div className="flex gap-3">
            <Button variant="outline" className="flex-1 border-white/10" onClick={() => { setDone(false); setStep(0); }}>
              Recalculate
            </Button>
            <Button className="flex-1 bg-primary text-primary-foreground glow-green" onClick={() => window.location.href = '/dashboard'}>
              View Dashboard
            </Button>
          </div>
        </motion.div>
      </div>
    );
  }

  const current = steps[step];
  const Icon = current.icon;

  return (
    <div className="min-h-screen pt-20 pb-12 px-4">
      <div className="max-w-2xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-8">
          <h1 className="font-display text-4xl font-black mb-2">
            <span className="gradient-text">Carbon Calculator</span>
          </h1>
          <p className="text-muted-foreground">Step {step + 1} of {steps.length}</p>
        </motion.div>

        {/* Step indicators */}
        <div className="flex gap-2 mb-8 justify-center" role="group" aria-label="Calculator steps">
          {steps.map((s, i) => {
            const S = s.icon;
            return (
              <div key={s.id}
                role="img"
                aria-label={`${s.label}${i < step ? ' (completed)' : i === step ? ' (current step)' : ''}`}
                className={`flex items-center justify-center w-9 h-9 rounded-lg border transition-all ${
                i === step ? 'bg-primary/20 border-primary/40 ' + s.color : i < step ? 'bg-primary/10 border-primary/20 text-primary' : 'bg-muted/30 border-white/6 text-muted-foreground'
              }`}>
                {i < step ? <CheckCircle2 className="w-4 h-4" aria-hidden="true" /> : <S className="w-4 h-4" aria-hidden="true" />}
              </div>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            transition={{ duration: 0.25 }}
            className="glass-card rounded-2xl border border-white/8 p-8 mb-6"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className={`w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center`}>
                <Icon className={`w-5 h-5 ${current.color}`} aria-hidden="true" />
              </div>
              <h2 className="font-display text-xl font-bold">{current.label}</h2>
            </div>

            {step === 0 && (
              <div className="space-y-5">
                <div>
                  <label id="transport-mode-label" className="text-sm text-muted-foreground mb-2 block">Primary transport mode</label>
                  <div className="grid grid-cols-2 gap-2" role="group" aria-labelledby="transport-mode-label">
                    {transportModes.map(m => (
                      <button key={m} type="button" onClick={() => set('transport_mode', m)}
                        aria-pressed={data.transport_mode === m}
                        className={`px-3 py-2.5 rounded-lg text-sm font-medium border transition-all capitalize ${
                          data.transport_mode === m ? 'bg-primary/20 border-primary/40 text-primary' : 'bg-white/3 border-white/8 text-muted-foreground hover:border-white/15'
                        }`}>
                        {m.replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label htmlFor="km-driven-slider" className="text-sm text-muted-foreground mb-2 block">Daily km driven: <span className="text-foreground font-semibold">{data.km_driven} km</span></label>
                  <Slider id="km-driven-slider" min={0} max={200} step={5} value={[data.km_driven]} onValueChange={([v]) => set('km_driven', v)} aria-label="Daily kilometers driven" className="w-full" />
                </div>
              </div>
            )}

            {step === 1 && (
              <div>
                <label htmlFor="kwh-slider" className="text-sm text-muted-foreground mb-2 block">Daily electricity usage: <span className="text-foreground font-semibold">{data.kwh_used} kWh</span></label>
                <Slider id="kwh-slider" min={0} max={50} step={0.5} value={[data.kwh_used]} onValueChange={([v]) => set('kwh_used', v)} aria-label="Daily electricity usage in kilowatt hours" className="w-full" />
                <div className="flex justify-between text-xs text-muted-foreground mt-1"><span>0 kWh</span><span>50 kWh</span></div>
              </div>
            )}

            {step === 2 && (
              <div>
                <label id="diet-type-label" className="text-sm text-muted-foreground mb-3 block">Your diet type</label>
                <div className="grid grid-cols-2 gap-2" role="group" aria-labelledby="diet-type-label">
                  {dietTypes.map(d => (
                    <button key={d} type="button" onClick={() => set('diet_type', d)}
                      aria-pressed={data.diet_type === d}
                      className={`px-4 py-3 rounded-lg text-sm font-medium border transition-all capitalize ${
                        data.diet_type === d ? 'bg-primary/20 border-primary/40 text-primary' : 'bg-white/3 border-white/8 text-muted-foreground hover:border-white/15'
                      }`}>
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 3 && (
              <div>
                <label id="shopping-freq-label" className="text-sm text-muted-foreground mb-3 block">Shopping frequency</label>
                <div className="grid grid-cols-2 gap-2" role="group" aria-labelledby="shopping-freq-label">
                  {shoppingFreqs.map(f => (
                    <button key={f} type="button" onClick={() => set('shopping_frequency', f)}
                      aria-pressed={data.shopping_frequency === f}
                      className={`px-4 py-3 rounded-lg text-sm font-medium border transition-all capitalize ${
                        data.shopping_frequency === f ? 'bg-primary/20 border-primary/40 text-primary' : 'bg-white/3 border-white/8 text-muted-foreground hover:border-white/15'
                      }`}>
                      {f}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 4 && (
              <div>
                <label htmlFor="waste-slider" className="text-sm text-muted-foreground mb-2 block">Daily waste produced: <span className="text-foreground font-semibold">{data.waste_kg} kg</span></label>
                <Slider id="waste-slider" min={0} max={10} step={0.5} value={[data.waste_kg]} onValueChange={([v]) => set('waste_kg', v)} aria-label="Daily waste produced in kilograms" className="w-full" />
              </div>
            )}

            {step === 5 && (
              <div>
                <label htmlFor="water-slider" className="text-sm text-muted-foreground mb-2 block">Daily water usage: <span className="text-foreground font-semibold">{data.water_liters} L</span></label>
                <Slider id="water-slider" min={0} max={500} step={10} value={[data.water_liters]} onValueChange={([v]) => set('water_liters', v)} aria-label="Daily water usage in liters" className="w-full" />
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {saveError && (
          <div role="alert" className="mb-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
            {saveError}
          </div>
        )}

        <div className="flex gap-3">
          {step > 0 && (
            <Button variant="outline" className="border-white/10 flex-1" onClick={() => setStep(s => s - 1)}>
              <ChevronLeft className="mr-1 w-4 h-4" aria-hidden="true" /> Back
            </Button>
          )}
          {step < steps.length - 1 ? (
            <Button className="bg-primary text-primary-foreground glow-green flex-1" onClick={() => setStep(s => s + 1)}>
              Next <ChevronRight className="ml-1 w-4 h-4" aria-hidden="true" />
            </Button>
          ) : (
            <Button className="bg-primary text-primary-foreground glow-green flex-1" onClick={handleFinish} disabled={saving}>
              {saving ? 'Saving...' : 'Calculate Results'} <Zap className="ml-1 w-4 h-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}