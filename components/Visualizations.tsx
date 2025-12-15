import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend, AreaChart, Area, XAxis, YAxis, CartesianGrid } from 'recharts';
import { CalculationResult } from '../types';

interface Props {
  results: CalculationResult;
}

const COLORS = ['#4F46E5', '#10B981', '#F59E0B', '#EF4444', '#6366F1'];

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0];
    return (
      <div className="bg-white p-3 rounded-lg shadow-lg border border-gray-100 text-sm">
        <p className="font-semibold text-gray-800">{data.name}</p>
        <p className="text-indigo-600 font-bold">
          {new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 2
          }).format(data.value)}
        </p>
      </div>
    );
  }
  return null;
};

const Visualizations: React.FC<Props> = ({ results }) => {
  const pieData = [
    { name: 'Principal & Interest', value: results.monthlyPrincipalInterest },
    { name: 'Property Tax', value: results.monthlyTax },
    { name: 'Home Insurance', value: results.monthlyInsurance },
    { name: 'HOA Fees', value: results.monthlyHOA },
    { name: 'PMI', value: results.monthlyPMI },
  ].filter(d => d.value > 0);

  const areaData = results.amortizationSchedule.filter((_, i) => i % 12 === 0).map(row => ({
    year: row.date.split(' ')[1],
    Balance: row.balance,
    Interest: row.totalInterest,
    Equity: row.equity
  }));

  return (
    <div className="space-y-8">
      {/* Monthly Breakdown Pie Chart */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Monthly Payment Breakdown</h3>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={80}
                paddingAngle={5}
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend verticalAlign="bottom" height={36}/>
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Amortization Area Chart */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Balance vs. Equity Over Time</h3>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={areaData}
              margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id="colorBalance" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#EF4444" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="#EF4444" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorEquity" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <XAxis dataKey="year" fontSize={12} tickMargin={10} />
              <YAxis fontSize={12} tickFormatter={(val) => `$${val/1000}k`} />
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <Tooltip formatter={(value: number) => `$${value.toLocaleString()}`} />
              <Area type="monotone" dataKey="Balance" stroke="#EF4444" fillOpacity={1} fill="url(#colorBalance)" />
              <Area type="monotone" dataKey="Equity" stroke="#10B981" fillOpacity={1} fill="url(#colorEquity)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default Visualizations;