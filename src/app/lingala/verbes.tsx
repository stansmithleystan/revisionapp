import { LangVerbs } from '../../components/lang/LangVerbs';
import { CourseContext, LN } from '../../lib/course';

export default function Verbes() {
  return (
    <CourseContext.Provider value={LN}>
      <LangVerbs />
    </CourseContext.Provider>
  );
}
