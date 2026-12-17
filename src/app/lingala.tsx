import { LangHome } from '../components/lang/LangHome';
import { CourseContext, LN } from '../lib/course';

export default function Accueil() {
  return (
    <CourseContext.Provider value={LN}>
      <LangHome />
    </CourseContext.Provider>
  );
}
