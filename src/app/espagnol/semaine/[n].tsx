import { LangWeek } from '../../../components/lang/LangWeek';
import { CourseContext, ES } from '../../../lib/course';

export default function Semaine() {
  return (
    <CourseContext.Provider value={ES}>
      <LangWeek />
    </CourseContext.Provider>
  );
}
