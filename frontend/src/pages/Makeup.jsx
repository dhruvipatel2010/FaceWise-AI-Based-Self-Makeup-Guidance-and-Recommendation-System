import { useState } from 'react'
import CategoryPage from '../components/CategoryPage'
import MakeupScanner from '../components/MakeupScanner'

export default function Makeup() {
  const [detected, setDetected] = useState(null)

  return (
    <CategoryPage
      category='makeup'
      title='Makeup'
      intro='Choose your occasion (Wedding, Date Night, Party, Office, Festive) and let our Machine Learning & Deep Learning models scan your face shape and skin tone to apply tailored makeup shades, contours, and Kaggle-matched cosmetic picks.'
      scanner={<MakeupScanner onDetected={setDetected} />}
      detectedInfo={detected}
    />
  )
}
