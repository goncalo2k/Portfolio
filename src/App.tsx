import './App.scss'

import ExperienceContainer from './components/experience-container/experience-container'
import Footer from './components/footer/footer'
import Intro from './components/intro/intro'
import PhotoGallery from './components/photo-gallery/photo-gallery'
/* import ProjectsCard from './components/projects-card/projects-card' */
import ProjectsContainer from './components/projects-container/projects-container'
import SocialsCard from './components/socials-card/socials-card'
import SpotifyCard from './components/spotify-card/spotify-card'
import Welcome from './components/welcome/welcome'
import { experienceData } from './data/experience'
/* import useSpotifyWebhookSubscription from './hooks/useSpotifyWebhookSubscription'
 */

function App() {
  /* useSpotifyWebhookSubscription(); */
  return (
    <>
      <Intro />
      <main>
        <div className='content-container'>
          <Welcome />
          <div className='content-container-row'>
            <div className='experience-container'>
              <ExperienceContainer experiences={experienceData} />
            </div>
            <div className='extra-content-container'>
              <SpotifyCard />
              <SocialsCard />
            </div>
          </div>
          <div className='content-container-row'>
            <ProjectsContainer />
          </div>
          <div className='content-container-row'>
            <PhotoGallery />
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}

export default App
