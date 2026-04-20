export interface MatchCandidate {
  gender: 'male' | 'female'
  age: number
  country_of_origin: string
  current_country: string
  city: string
  profession: string
}

export interface ViewerProfile extends MatchCandidate {
  preferred_min_age: number
  preferred_max_age: number
}

export interface ScoredCandidate extends MatchCandidate {
  score: number
  reasons: string[]
}

export function scoreCandidate(viewer: ViewerProfile, candidate: MatchCandidate): ScoredCandidate {
  const reasons: string[] = []
  let score = 0

  if (viewer.gender === candidate.gender) {
    return { ...candidate, score: 0, reasons: ['same_gender_filtered'] }
  }

  score += 25
  reasons.push('opposite_gender_preference')

  if (viewer.city.trim().toLowerCase() === candidate.city.trim().toLowerCase()) {
    score += 35
    reasons.push('same_city')
  }

  if (viewer.current_country.trim().toLowerCase() === candidate.current_country.trim().toLowerCase()) {
    score += 25
    reasons.push('same_residence_country')
  }

  if (viewer.country_of_origin.trim().toLowerCase() === candidate.country_of_origin.trim().toLowerCase()) {
    score += 30
    reasons.push('same_country_of_origin')
  }

  if (candidate.age >= viewer.preferred_min_age && candidate.age <= viewer.preferred_max_age) {
    score += 14
    reasons.push('preferred_age_range')
  } else if (candidate.age >= viewer.preferred_min_age - 3 && candidate.age <= viewer.preferred_max_age + 3) {
    score += 6
    reasons.push('near_age_range')
  }

  if (viewer.profession.trim().toLowerCase() === candidate.profession.trim().toLowerCase()) {
    score += 10
    reasons.push('shared_profession')
  }

  return { ...candidate, score, reasons }
}
