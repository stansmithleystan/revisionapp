import { LangWeek } from '../../../components/lang/LangWeek';
import { CourseContext, CR } from '../../../lib/course';

export default function Semaine() {
  return (
    <CourseContext.Provider value={CR}>
      <LangWeek />
    </CourseContext.Provider>
  );
}
