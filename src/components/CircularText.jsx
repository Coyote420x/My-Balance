import './CircularText.css'

export default function CircularText({
  text = 'MY BALANCE • FINANZAS Y PRODUCCIÓN • ',
  spinDuration = 18,
  size = 330,
  fontSize = 14,
  color = '#0b0d09',
  className = '',
  style,
}) {
  const letters = Array.from(text)

  return (
    <div
      className={`circular-text ${className}`.trim()}
      style={{
        width: size,
        height: size,
        color,
        '--ct-duration': `${spinDuration}s`,
        '--ct-hover-duration': `${Math.max(4, spinDuration * 0.4)}s`,
        '--ct-font-size': `${fontSize}px`,
        ...style,
      }}
      aria-hidden="true"
    >
      {letters.map((letter, i) => {
        const deg = (360 / letters.length) * i
        return (
          <span
            key={i}
            style={{
              transform: `rotate(${deg}deg)`,
            }}
          >
            {letter}
          </span>
        )
      })}
    </div>
  )
}
