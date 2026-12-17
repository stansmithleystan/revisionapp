import { LangWeek } from '../../../components/lang/LangWeek';
import { CourseContext, EN } from '../../../lib/course';

export default function Semaine() {
  return (
    <CourseContext.Provider value={EN}>
      <LangWeek />
    </CourseContext.Provider>
  );
}
