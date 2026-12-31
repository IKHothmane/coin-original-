"use client";
import { useState } from "react";
const sizes = [
  [
    ["38", "6.5", "5.5", "24.0"],
    ["39", "7", "6", "24.5"],
    ["40", "7.5", "6.5", "25.0"],
    ["41", "8.5", "7.5", "26.0"],
    ["42", "9", "8", "26.5"],
    ["43", "10", "9", "27.5"],
    ["44", "10.5", "9.5", "28.0"],
    ["45", "11", "10", "28.5"],
    ["46", "12", "11", "29.5"],
  ],
  [
    ["35.5", "5.5", "3", "22.5"],
    ["36", "6", "3.5", "23.0"],
    ["36.5", "6.5", "4", "23.5"],
    ["37.5", "7", "4.5", "24.0"],
    ["38", "7.5", "5", "24.5"],
    ["38.5", "8", "5.5", "25.0"],
    ["39", "8.5", "6", "25.5"],
    ["40", "9", "6.5", "26.0"],
    ["41", "10", "7.5", "26.5"],
  ],
  [
    ["28", "11C", "10C", "17.0"],
    ["29", "12C", "11C", "18.0"],
    ["30", "13C", "12C", "19.0"],
    ["31", "13.5C", "13C", "19.5"],
    ["32", "1Y", "13.5C", "20.0"],
    ["33", "2Y", "1", "20.5"],
    ["34", "3Y", "2", "21.5"],
    ["35", "3.5Y", "3", "22.0"],
  ],
];
export function SizeGuide({
  choose,
  available,
}: {
  choose?: (v: string) => void;
  available?: string[];
}) {
  const [index, tab] = useState(0);
  return (
    <div className="co-stack">
      <div className="co-row">
        {["Homme", "Femme", "Enfant"].map((label, i) => (
          <button key={label} aria-pressed={i === index} onClick={() => tab(i)}>
            {label}
          </button>
        ))}
      </div>
      <table>
        <caption>Tableau de conversion des tailles</caption>
        <thead>
          <tr>
            {["EU", "US", "UK", "CM"].map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sizes[index].map((row) => (
            <tr key={row[0]}>
              {row.map((v, i) => (
                <td key={i}>
                  {i === 0 && choose ? (
                    <button
                      disabled={!available?.includes(v)}
                      onClick={() => choose(v)}
                    >
                      {v}
                    </button>
                  ) : (
                    v
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div>
        <strong>Comment mesurer votre pied</strong>
        <img
          src="/mobile/foot_measurement_diagram.webp"
          alt="Mesure du pied"
          width="300"
        />
        <p>
          Mesurez du talon au bout du gros orteil en fin de journée. Les tailles
          sont indicatives.
        </p>
      </div>
    </div>
  );
}
