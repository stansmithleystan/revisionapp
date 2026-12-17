import { LangWeek } from '../../../components/lang/LangWeek';
import { CourseContext, PL } from '../../../lib/course';

export default function Semaine() {
  return (
    <CourseContext.Provider value={PL}>
      <LangWeek />
    </CourseContext.Provider>
  );
}
