import { LangWeek } from '../../../components/lang/LangWeek';
import { CourseContext, KO } from '../../../lib/course';

export default function Semaine() {
  return (
    <CourseContext.Provider value={KO}>
      <LangWeek />
    </CourseContext.Provider>
  );
}
