export interface StatCard {
  icon: string;
  title: string;
  value: string | number;
  color: 'orange' | 'blue' | 'green' | 'red' | 'purple';
  trend?: {
    value: number;
    isPositive: boolean;
  };
}

interface Props {
  cards: StatCard[];
}

export default function StatCards({ cards = [] }: Props) {
  const getColorClasses = (color: string) => {
    switch (color) {
      case 'orange':
        return 'bg-[#fb4903] text-white border-black';
      case 'blue':
        return 'bg-[#4da2ff] text-black border-black';
      case 'green':
        return 'bg-[#55db9c] text-black border-black';
      case 'red':
        return 'bg-[#fb4903] text-white border-black';
      case 'purple':
        return 'bg-[#e9ccff] text-black border-black';
      default:
        return 'bg-black text-white border-black';
    }
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5" dir="rtl">
      {cards.map((card, index) => (
        <div
          key={index}
          className={`${getColorClasses(
            card.color
          )} rounded-[20px] border p-4 transition-all hover:-translate-y-0.5`}
        >
          <div className="flex items-start justify-between mb-2">
            <div className="text-2xl">{card.icon}</div>
            {card.trend && (
              <div className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-black/10 border border-current">
                {card.trend.isPositive ? '▲' : '▼'} {card.trend.value}%
              </div>
            )}
          </div>
          <div className="text-2xl font-black mb-1 truncate font-mono">{card.value}</div>
          <div className="text-xs opacity-80 font-medium truncate">{card.title}</div>
        </div>
      ))}
    </div>
  );
}
