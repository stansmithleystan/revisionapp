import { LangWeek } from '../../../components/lang/LangWeek';
import { CourseContext, JA } from '../../../lib/course';

export default function Semaine() {
  return (
    <CourseContext.Provider value={JA}>
      <LangWeek />
    </CourseContext.Provider>
  );
}
