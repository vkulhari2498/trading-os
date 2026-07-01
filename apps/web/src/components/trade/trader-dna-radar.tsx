'use client';
import { RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer } from 'recharts';

interface DNAData {
  patternRecognition: number;
  riskDiscipline: number;
  emotionalControl: number;
  consistency: number;
  adaptability: number;
  learningVelocity: number;
}

export function TraderDNARadar({ dna }: { dna: DNAData }) {
  const data = [
    { axis: 'Pattern Recognition', value: dna.patternRecognition },
    { axis: 'Risk Discipline', value: dna.riskDiscipline },
    { axis: 'Emotional Control', value: dna.emotionalControl },
    { axis: 'Consistency', value: dna.consistency },
    { axis: 'Adaptability', value: dna.adaptability },
    { axis: 'Learning Velocity', value: dna.learningVelocity },
  ];

  return (
    <ResponsiveContainer width="100%" height={280}>
      <RadarChart data={data} outerRadius="75%">
        <PolarGrid stroke="hsl(var(--border))" />
        <PolarAngleAxis dataKey="axis" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} />
        <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
        <Radar dataKey="value" stroke="hsl(217 91% 60%)" fill="hsl(217 91% 60%)" fillOpacity={0.25} strokeWidth={2} />
      </RadarChart>
    </ResponsiveContainer>
  );
}
