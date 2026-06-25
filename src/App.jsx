import { Routes, Route, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import Landing from './pages/Landing.jsx'
import SphereStage from './pages/SphereStage.jsx'
import Article from './pages/Article.jsx'
import { prefersReducedMotion } from './lib/motion.js'

export default function App() {
  const location = useLocation()
  const reduce = prefersReducedMotion()
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={{ opacity: reduce ? 1 : 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: reduce ? 1 : 0, transition: { duration: reduce ? 0 : 0.14, ease: [0.23, 1, 0.32, 1] } }}
        transition={{ duration: reduce ? 0 : 0.26, ease: [0.23, 1, 0.32, 1] }}
      >
        <Routes location={location}>
          <Route path="/" element={<Landing />} />
          <Route path="/sphere" element={<SphereStage />} />
          <Route path="/article/:id" element={<Article />} />
          <Route path="*" element={<Landing />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  )
}
