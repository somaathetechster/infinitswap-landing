'use client';
// Pick a shape and a colour, see it, take the file.
import { useState } from 'react';

type Shape = { id: string; label: string; stem: string; big: string; small: string; colours: string[]; pdf: boolean };
const FULL = ['colour-for-light-backgrounds', 'colour-for-dark-backgrounds', 'white', 'blue', 'navy', 'black'];
const SHAPES: Shape[] = [
  { id: 'logo', label: 'Logo with name', stem: 'logo', big: '3000px', small: '1200px', colours: FULL, pdf: true },
  { id: 'stacked', label: 'Stacked', stem: 'stacked', big: '2400px', small: '1000px', colours: FULL, pdf: true },
  {
    id: 'symbol',
    label: 'Symbol only',
    stem: 'symbol',
    big: '2048px',
    small: '512px',
    colours: ['colour', 'colour-white-edge', 'white', 'blue', 'navy', 'black'],
    pdf: true,
  },
  {
    id: 'name',
    label: 'Name only',
    stem: 'name',
    big: '3000px',
    small: '1200px',
    colours: ['white', 'blue', 'navy', 'black'],
    pdf: true,
  },
  {
    id: 'icon',
    label: 'Profile picture',
    stem: 'icon',
    big: '1024px',
    small: '400px',
    colours: ['blue', 'white', 'navy'],
    pdf: false,
  },
];
const COLOURS: Record<string, { label: string; dot: string; on: string }> = {
  'colour-for-light-backgrounds': { label: 'Full colour, for light backgrounds', dot: 'two', on: 'day' },
  colour: { label: 'Full colour, for light backgrounds', dot: 'two', on: 'day' },
  'colour-for-dark-backgrounds': { label: 'Full colour, for dark backgrounds', dot: 'two edge', on: 'navy' },
  'colour-white-edge': { label: 'Full colour, for dark backgrounds', dot: 'two edge', on: 'navy' },
  white: { label: 'White', dot: 'white', on: 'blue' },
  blue: { label: 'Blue', dot: 'blue', on: 'day' },
  navy: { label: 'Navy', dot: 'navy', on: 'day' },
  black: { label: 'Black', dot: 'black', on: 'paper' },
};

export default function LogoPicker() {
  const [shape, setShape] = useState(SHAPES[0]!);
  const [want, setWant] = useState(0);
  // Remember the colour by name, so switching shape keeps it when that shape has it.
  const label = COLOURS[shape.colours[want] ?? shape.colours[0]!]!.label;
  const colour = shape.colours[want] ?? shape.colours[0]!;
  const pick = (next: Shape) => {
    const same = next.colours.findIndex((c) => COLOURS[c]!.label === label);
    setShape(next);
    setWant(Math.max(same, 0));
  };
  const file = `/press/logos/infinitswap-${shape.stem}-${colour}`;
  const look = COLOURS[colour]!;
  return (
    <div className="picker">
      <div className={`view on-${shape.id === 'icon' ? 'sky' : look.on}`}>
        <img key={file} className={`is-${shape.id}`} src={`${file}.svg`} alt={`Infinitswap ${shape.label}, ${look.label}`} />
      </div>
      <div className="choose">
        <fieldset>
          <legend>Shape</legend>
          <div className="shapes">
            {SHAPES.map((s) => (
              <label key={s.id}>
                <input type="radio" name="logo-shape" checked={s.id === shape.id} onChange={() => pick(s)} />
                <span>{s.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Colour</legend>
          <div className="colours">
            {shape.colours.map((c, i) => (
              <label key={c}>
                <input type="radio" name="logo-colour" checked={c === colour} onChange={() => setWant(i)} />
                <span>
                  <i className={COLOURS[c]!.dot} aria-hidden="true" />
                  {COLOURS[c]!.label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <p className="get">Download this one</p>
          <div className="files">
            <a href={`${file}.svg`} download>
              <b>SVG</b> Websites, apps
            </a>
            <a href={`${file}-${shape.big}.png`} download>
              <b>PNG</b> Slides, social posts
            </a>
            {shape.pdf ? (
              <a href={`${file}.pdf`} download>
                <b>PDF</b> Print
              </a>
            ) : (
              <a href={`${file}-${shape.small}.png`} download>
                <b>Small PNG</b> Profile pictures
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
