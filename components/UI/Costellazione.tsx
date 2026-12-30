import React from "react";
import Svg, { Circle, Line } from "react-native-svg";
import { stelleAccese, type Segno } from "@/lib/data/zodiaco";

// Costellazione di un segno: si accende una stella alla volta salendo di livello
export function Costellazione({ segno, livello, lato }: { segno: Segno; livello: number; lato: number }) {
  const { stelle, linee } = segno.cielo, { accese } = stelleAccese(segno, livello);
  return (
    <Svg width={lato} height={lato} viewBox="-4 -4 108 108" accessibilityLabel={`Costellazione: ${accese} stelle accese su ${stelle.length}`}>
      {linee.map(([a, b]) => {
        const viva = a < accese && b < accese;
        return <Line key={`${a}-${b}`} x1={stelle[a][0]} y1={stelle[a][1]} x2={stelle[b][0]} y2={stelle[b][1]} stroke={viva ? "#FFE296" : "#FFFFFF"} strokeOpacity={viva ? 0.8 : 0.2} strokeWidth={viva ? 1 : 0.7} strokeDasharray={viva ? undefined : "2 2"} />;
      })}
      {stelle.map(([x, y], i) => (
        <React.Fragment key={i}>
          {i < accese && <Circle cx={x} cy={y} r={5} fill="#FFD86B" fillOpacity={0.28} />}
          <Circle cx={x} cy={y} r={i < accese ? 2.6 : 1.7} fill={i < accese ? "#FFF3C4" : "#8E92A8"} />
        </React.Fragment>
      ))}
    </Svg>
  );
}
