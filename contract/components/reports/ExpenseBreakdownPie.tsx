import React, { useState } from 'react';
import { PieChart, Pie, Cell, Sector, ResponsiveContainer } from 'recharts';
import { formatCurrency } from '../../utils/formatters';

const ActiveShape = (props: any) => {
    const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill, payload, percent, value, theme } = props;
    const textColor = theme === 'dark' ? '#ffffff' : '#111111';
    
    return (
        <g>
            <Sector cx={cx} cy={cy} innerRadius={innerRadius} outerRadius={outerRadius + 6} startAngle={startAngle} endAngle={endAngle} fill={fill} style={{ filter: `drop-shadow(0 0 8px ${fill})` }} />
            <text x={cx} y={cy - 10} textAnchor="middle" fill={textColor} fontSize="1rem" fontWeight="bold">{payload.name}</text>
            <text x={cx} y={cy + 12} textAnchor="middle" fill={fill} fontSize="1.25rem" fontWeight="bold">{formatCurrency(value)}</text>
            <text x={cx} y={cy + 30} textAnchor="middle" fill={textColor} fontSize="0.8rem" opacity={0.7}>{`${(percent * 100).toFixed(1)}%`}</text>
        </g>
    );
};

export const ExpenseBreakdownPie: React.FC<{ data: any[], theme: 'light' | 'dark', onSliceClick: (category: string) => void }> = ({ data, theme, onSliceClick }) => {
    const [activeIndex, setActiveIndex] = useState(-1);
    const colors = ['#FF7A00', '#10b981', '#0891b2', '#f59e0b', '#a855f7', '#64748b'];

    return (
        <div style={{ width: '100%', height: 300 }}>
            <ResponsiveContainer>
                <PieChart>
                    <Pie
                        data={data}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={90}
                        paddingAngle={3}
                        cornerRadius={5}
                        activeIndex={activeIndex as any}
                        activeShape={(props) => <ActiveShape {...props} theme={theme} />}
                        onMouseEnter={(_, index) => setActiveIndex(index)}
                        onMouseLeave={() => setActiveIndex(-1)}
                        onClick={(_, index) => onSliceClick(data[index].name)}
                    >
                        {data.map((entry, index) => <Cell key={`cell-${index}`} fill={colors[index % colors.length]} cursor="pointer" />)}
                    </Pie>
                </PieChart>
            </ResponsiveContainer>
        </div>
    );
};