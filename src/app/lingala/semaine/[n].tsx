import { LangWeek } from '../../../components/lang/LangWeek';
import { CourseContext, LN } from '../../../lib/course';

export default function Semaine() {
  return (
    <CourseContext.Provider value={LN}>
      <LangWeek />
    </CourseContext.Provider>
  );
}
