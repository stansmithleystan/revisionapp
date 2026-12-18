import { LangWeek } from '../../../components/lang/LangWeek';
import { CourseContext, LR } from '../../../lib/course';

export default function Semaine() {
  return (
    <CourseContext.Provider value={LR}>
      <LangWeek />
    </CourseContext.Provider>
  );
}
