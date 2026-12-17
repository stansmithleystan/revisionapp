import { LangRevision } from '../../components/lang/LangRevision';
import { CourseContext, LN } from '../../lib/course';

export default function Revision() {
  return (
    <CourseContext.Provider value={LN}>
      <LangRevision />
    </CourseContext.Provider>
  );
}
