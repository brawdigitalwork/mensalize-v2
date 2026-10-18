import type { HTMLAttributes, ReactNode } from 'react'
import './Card.css'

type CardProps = HTMLAttributes<HTMLElement> & {
  children: ReactNode
}

function Card({ children, className = '', ...props }: CardProps) {
  return (
    <section className={`card ${className}`} {...props}>
      {children}
    </section>
  )
}

export default Card
