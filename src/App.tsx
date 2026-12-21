import './App.scss'

import Background from './components/background/background'
import Contact from './components/contact/contact'
import Hero from './components/hero/hero'
import Intro from './components/intro/intro'
import Photos from './components/photos/photos'
import Projects from './components/projects/projects'
import Work from './components/work/work'

function App() {
  return (
    <>
      <Intro />
      <Hero />
      <main>
        <Work />
        <Projects />
        <Background />
        <Photos />
      </main>
      <Contact />
    </>
  )
}

export default App
