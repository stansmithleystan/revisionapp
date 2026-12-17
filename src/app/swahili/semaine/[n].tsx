import { LangWeek } from '../../../components/lang/LangWeek';
import { CourseContext, SW } from '../../../lib/course';

export default function Semaine() {
  return (
    <CourseContext.Provider value={SW}>
      <LangWeek />
    </CourseContext.Provider>
  );
}
